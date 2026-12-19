import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("scanner catches all 5 DNS rebinding flaws", () => {
  const dirty = [
    "export default { server: { allowedHosts: 'all' } };",
    "http.createServer((req, res) => { res.setHeader('Access-Control-Allow-Origin', '*'); }).listen(3000, '0.0.0.0');",
    "const ip = await dns.lookup(u.hostname); await fetch(u.toString()); // localhost daemon",
  ].join("\n");
  const rules = new Set(scanText(dirty, "daemon.ts").map((f) => f.ruleId));
  assert.equal(rules.size, 5);
  assert.equal(scanText("http.createServer((req, res) => { if (!req.headers.host) return; }).listen(3000, '127.0.0.1');\n", "ok.ts").length, 0);
});

test("generator validates hosts/port and blocks rebinding Host headers", async () => {
  assert.equal(generate({ input: "allowedHosts=* port=3000" }).ok, false);
  const res = generate({ input: "allowedHosts=localhost,127.0.0.1 port=3000" });
  assert.equal(res.ok, true);
  const mod = await import("data:text/javascript;base64," + Buffer.from(res.code).toString("base64"));
  assert.equal(mod.checkLoopbackAdmission({ headers: { host: "rebind.example.com:3000" } }).ok, false);
  assert.equal(mod.checkLoopbackAdmission({ headers: { host: "127.0.0.1:3000", origin: "http://evil.example.com" } }).ok, false);
  assert.equal(mod.checkLoopbackAdmission({ headers: { host: "127.0.0.1:3000" } }).ok, true);
});

test("Cordis plugin owner gate works", async () => {
  const routes = []; const tools = new Map();
  applyPlugin({
    inject: (deps, fn) => {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.set(t.name, t) } });
      if (deps.includes("webServer")) fn({ connection: { ownerId: "u1" }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  let status = 0;
  const resMock = { headersSent: false, writeHead: (s) => { status = s; }, end: () => {} };
  await routes[0].handler({ method: "GET", url: "/dsh-dns-rebind-guard/api/state", headers: {} }, resMock, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ method: "GET", url: "/dsh-dns-rebind-guard/api/state", headers: {} }, resMock, { principal: { kind: "owner" } });
  assert.equal(status, 200);
  assert.equal(tools.size, 2);
});
