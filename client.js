/**
 * dsh-dns-rebind-guard — Browser UI (Apple HIG DNS Rebind Guard Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-dns-rebind-guard",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-dns-rebind-guard-panel";
    const SIDE_ID = "dsh-dns-rebind-guard-side";
    const API_BASE = "/dsh-dns-rebind-guard/api";
    const STYLE_ID = "dsh-dns-rebind-guard-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "DNS Rebind Guard",
        "subtitle": "allowedHosts:all · 0.0.0.0 Bind · No Host Check · Double-DNS TOCTOU · Local * CORS",
        "auditTab": "Rebind Risks",
        "guardTab": "Host Guard Gen",
        "hits": "Rebind Risks",
        "scanBtn": "Audit Localhost",
        "genBtn": "Generate Host Guard",
        "noScan": "Click Audit Localhost to block malicious tabs from hitting local dev/RPC daemons.",
        "cleanMsg": "Local listeners bind 127.0.0.1 and enforce exact Host & Origin allowlists."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "DNS Rebind Guard 本地服务防劫持",
        "subtitle": "allowedHosts 全放行 · 0.0.0.0 绑定 · 漏验 Host 头 · 双重解析 TOCTOU · 本地通配跨域",
        "auditTab": "重绑定风险",
        "guardTab": "Host 守卫生成",
        "hits": "重绑定隐患",
        "scanBtn": "审计本地端口安全",
        "genBtn": "生成 Host/Origin 守卫",
        "noScan": "点击「审计本地端口安全」，防止恶意网页借 DNS 重绑定接管本地调试或模型服务。",
        "cleanMsg": "监听地址、Host 精确比对与 Origin 校验均已锁定在环回白名单！"
      }
    };

    const CSS = `
.dr-root { --dr-bg:#f5f5f7; --dr-surface:#ffffff; --dr-glass:rgba(255,255,255,0.78); --dr-fill:rgba(118,118,128,0.12); --dr-border:rgba(60,60,67,0.12); --dr-text:#1d1d1f; --dr-text-2:rgba(29,29,31,0.68); --dr-blue:#0071e3; --dr-green:#248a3d; --dr-red:#d70015; --dr-red-tint:rgba(255,59,48,0.14); --dr-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --dr-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--dr-font); color:var(--dr-text); background:var(--dr-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .dr-root,[data-theme="dark"] .dr-root,[data-color-mode="dark"] .dr-root { --dr-bg:#000000; --dr-surface:#1c1c1e; --dr-glass:rgba(28,28,30,0.78); --dr-fill:rgba(118,118,128,0.24); --dr-border:rgba(255,255,255,0.12); --dr-text:#f5f5f7; --dr-text-2:rgba(245,245,247,0.70); --dr-blue:#0a84ff; --dr-green:#30d158; --dr-red:#ff453a; --dr-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .dr-root { --dr-bg:#000000; --dr-surface:#1c1c1e; --dr-glass:rgba(28,28,30,0.78); --dr-fill:rgba(118,118,128,0.24); --dr-border:rgba(255,255,255,0.12); --dr-text:#f5f5f7; --dr-text-2:rgba(245,245,247,0.70); --dr-blue:#0a84ff; --dr-green:#30d158; --dr-red:#ff453a; --dr-red-tint:rgba(255,69,58,0.18); } }
.dr-num { font-variant-numeric:tabular-nums; }
.dr-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--dr-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--dr-border); flex-wrap:wrap; }
.dr-seg { display:inline-flex; padding:2px; gap:2px; background:var(--dr-fill); border-radius:10px; }
.dr-seg button { border:0; background:transparent; color:var(--dr-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.dr-seg button[aria-selected="true"] { background:var(--dr-surface); color:var(--dr-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.dr-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--dr-fill); color:var(--dr-text); }
.dr-btn-primary { background:var(--dr-blue); color:#fff; }
.dr-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.dr-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.dr-card { background:var(--dr-surface); border:1px solid var(--dr-border); border-radius:14px; padding:13px 15px; }
.dr-kpi-label { font-size:11px; color:var(--dr-text-2); font-weight:500; }
.dr-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.dr-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--dr-border); background:var(--dr-fill); cursor:pointer; }
.dr-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.dr-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--dr-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--dr-text); font-family:var(--dr-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M12 3L19 7L19 17L12 21L5 17L5 7L12 3M9 12L15 12M12 9L12 15" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "dr-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("allowedHosts=localhost,127.0.0.1 port=3000");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "dr-root" },
        h("div", { className: "dr-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--dr-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "dr-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "dr-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "dr-btn dr-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "dr-body" },
          h("div", { className: "dr-bento dr-num" },
            h("div", { className: "dr-card" }, h("div", { className: "dr-kpi-label" }, t.filesScanned), h("div", { className: "dr-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "dr-card" }, h("div", { className: "dr-kpi-label" }, t.hits), h("div", { className: "dr-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--dr-red)" : "var(--dr-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "dr-card" }, h("div", { className: "dr-kpi-label" }, t.critical), h("div", { className: "dr-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--dr-red)" : "var(--dr-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "dr-card" }, h("div", { className: "dr-kpi-label" }, t.liveAlerts), h("div", { className: "dr-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "dr-card", style: { color: "var(--dr-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "dr-card", style: { color: "var(--dr-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "dr-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--dr-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "dr-badge", style: { background: "var(--dr-red-tint)", color: "var(--dr-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--dr-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--dr-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "dr-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "dr-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "dr-btn dr-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--dr-mono)", fontSize: 11.5, background: "var(--dr-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "dr-pill dr-num", onClick, title: "Open DNS Rebind Guard" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `DNS · ${c} risks` : "DNS · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 146, label: () => "DNS Rebind Guard" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "DNS Rebind Guard",
          guide: [{ id: "drguide", order: 136, title: () => "DNS Rebind Guard", description: () => "DNS Rebinding & Local Daemon Protection Auditor" }],
        }), "dsh-dns-rebind-guard: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-dns-rebind-guard-hdr", order: 118 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
