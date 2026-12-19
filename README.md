# dsh-dns-rebind-guard

Zero-token DNS rebinding & local-daemon hijacking auditor: flags wildcard allowedHosts:'all'/disableHostCheck, local servers binding 0.0.0.0, createServer missing Host allowlist checks, double-DNS TOCTOU fetches, and wildcard CORS on localhost daemons, with a Host/Origin guard.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `dns_rebind_guard_scan`: Scan JS/TS and Python server/dev configs for wildcard allowedHosts, 0.0.0.0 binds, missing Host validation, double-DNS TOCTOU, and permissive localhost CORS.
- `dns_rebind_guard_generate_host_guard`: Generate zero-dep Host & Origin allowlist guard for local daemons from 'allowedHosts=localhost,127.0.0.1 port=3000'.

## Develop

```bash
npm run check
```

## License

MIT
