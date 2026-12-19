function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "allowedHosts=localhost,127.0.0.1 port=3000" } = {}) {
  const kv = parseKv(input);
  const hosts = String(kv.allowedHosts || "localhost,127.0.0.1").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const port = Number(kv.port || 3000);
  if (hosts.some((h) => h === "*" || h === "0.0.0.0") || !Number.isInteger(port) || port < 1 || port > 65535) {
    return { ok: false, error: "allowedHosts cannot be wildcard and port must be 1..65535." };
  }
  const exactHosts = [];
  for (const h of hosts) { exactHosts.push(h); exactHosts.push(h + ":" + port); }
  const lines = [
    "const ALLOWED_HOST_HEADERS = new Set(" + JSON.stringify(exactHosts) + ");",
    "const ALLOWED_ORIGINS = new Set(" + JSON.stringify(exactHosts.map((h) => "http://" + h)) + ");",
    "",
    "export function checkLoopbackAdmission(req) {",
    "  const host = String(req.headers?.host || \"\").toLowerCase();",
    "  if (!ALLOWED_HOST_HEADERS.has(host)) return { ok: false, status: 403, reason: \"invalid-host\" };",
    "  const origin = req.headers?.origin ? String(req.headers.origin).toLowerCase() : \"\";",
    "  if (origin && !ALLOWED_ORIGINS.has(origin)) return { ok: false, status: 403, reason: \"invalid-origin\" };",
    "  return { ok: true };",
    "}",
  ];
  return { ok: true, allowedHosts: hosts, port, code: lines.join("\n") + "\n" };
}
