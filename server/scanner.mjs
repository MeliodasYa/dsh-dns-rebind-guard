import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".html", ".css", ".scss", ".conf", ".prisma", ".avsc", ".json", ".yml", ".yaml"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || norm.endsWith("package-lock.json") || norm.endsWith("last-scan.json")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py" && ext !== ".conf" && ext !== ".yml" && ext !== ".yaml") {
    src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  }
  return src.split(/\r?\n/).map((line) => {
    if (ext === ".py" || ext === ".conf" || ext === ".yml" || ext === ".yaml") return line.replace(/(^|\s)#.*$/, "$1");
    return line.replace(/(^|[^:"'\\])\/\/.*$/, "$1");
  });
}

export function scanText(rawText, fileLabel = "vite.config.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (/allowedHosts\s*:\s*(?:true|["']all["'])|disableHostCheck\s*:\s*true/i.test(code)) {
      push("DNSREBIND_WILDCARD_ALLOWED_HOSTS", "CRITICAL", i, 0,
        "Disabling Host allowlist checks allows remote websites to access local dev servers via DNS rebinding.",
        "Restrict allowedHosts to explicit localhost / approved hostnames.");
    }
    if (/\.listen\s*\(\s*\d+\s*,\s*["']0\.0\.0\.0["']/i.test(code)) {
      push("DNSREBIND_LOCAL_DAEMON_0000_BIND", "HIGH", i, 0,
        "Binding local daemon sockets to 0.0.0.0 exposes admin/RPC ports across the LAN.",
        "Bind local daemons explicitly to 127.0.0.1.");
    }
    if (/createServer\s*\(/.test(code) && !/headers\.host|validateHost/i.test(lines.slice(i, i + 4).join(" "))) {
      push("DNSREBIND_MISSING_HOST_HEADER_CHECK", "HIGH", i, 0,
        "Local HTTP server handler accepts requests without validating the HTTP Host header.",
        "Reject requests whose Host header does not match an expected loopback hostname.");
    }
    if (/dns\.lookup\s*\(/.test(code) && /fetch\s*\(|request\s*\(/.test(lines.slice(i, i + 4).join(" "))) {
      push("DNSREBIND_DOUBLE_LOOKUP_TOCTOU", "HIGH", i, 0,
        "Validating dns.lookup() before calling fetch() introduces a DNS-rebinding TOCTOU race.",
        "Connect directly to the validated resolved IP with custom TLS servername.");
    }
    if (/Access-Control-Allow-Origin["']?\s*[,:=]\s*["']\*["']/i.test(code) && /localhost|127\.0\.0\.1|0\.0\.0\.0|daemon/i.test(lines.join("\n"))) {
      push("DNSREBIND_PERMISSIVE_CORS_ON_LOCALHOST", "HIGH", i, 0,
        "Wildcard CORS on a localhost service lets any public web origin read local responses.",
        "Deny cross-origin reads or check exact allowed origins.");
    }
  }
  return findings;
}
