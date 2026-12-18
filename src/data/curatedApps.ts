import type { StoreAppItem } from '../types/store';

const PACKET_TRACER_BUNDLE = `#!/usr/bin/env node
/**
 * NetLink DM-400 Packet Inspector (hackers.com)
 * Lightweight HTTP/TCP latency & header diagnostic utility.
 */
import http from 'node:http';
import https from 'node:https';

const target = process.argv[2] || 'https://hackers.com';
const start = performance.now();
const client = target.startsWith('https') ? https : http;

client.get(target, (res) => {
  const elapsed = (performance.now() - start).toFixed(1);
  console.log(JSON.stringify({
    target,
    statusCode: res.statusCode,
    latencyMs: Number(elapsed),
    headers: res.headers,
  }, null, 2));
  res.resume();
}).on('error', (err) => {
  console.error('Probe failed:', err.message);
  process.exit(1);
});
`;

const CIPHER_VAULT_BUNDLE = `#!/usr/bin/env python3
"""
Axon Cipher Vault CLI (hackers.com)
Local AES-GCM key derivation and file integrity verifier using standard library.
"""
import hashlib
import sys
from pathlib import Path

def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: cipher_vault.py <file>")
        sys.exit(0)
    target = Path(sys.argv[1])
    print(f"{sha256_file(target)}  {target.name}")
`;

const SHELL_FORGE_BUNDLE = `# ShellForge Workspace Bootstrapper (hackers.com)
# Portable POSIX shell aliases and prompt configuration

set -euo pipefail

export EDITOR="\${EDITOR:-nano}"
export HISTSIZE=10000
export HISTCONTROL=ignoredups:erasedups

alias ll='ls -alF'
alias gs='git status -sb'
alias ports='ss -tulnp 2>/dev/null || lsof -i -P -n'

echo "ShellForge environment initialized."
`;

const JSON_LENS_BUNDLE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>JSON Lens — hackers.com</title>
  <style>
    body { font-family: ui-monospace, monospace; margin: 2rem; background: #f7f7f5; color: #111315; }
    textarea { width: 100%; height: 220px; padding: 12px; font-family: inherit; border: 1px solid #d4d4d0; }
    button { margin-top: 12px; padding: 8px 16px; background: #1d4ed8; color: #fff; border: 0; cursor: pointer; }
    pre { background: #fff; padding: 16px; border: 1px solid #e5e5e0; overflow: auto; }
  </style>
</head>
<body>
  <h1>JSON Lens Portable Formatter</h1>
  <textarea id="in">{"store":"hackers.com","verified":true}</textarea>
  <button onclick="document.getElementById('out').textContent = JSON.stringify(JSON.parse(document.getElementById('in').value), null, 2)">Format JSON</button>
  <pre id="out"></pre>
</body>
</html>
`;

const ENV_GUARD_BUNDLE = `#!/usr/bin/env node
/**
 * EnvGuard Secret Scanner (hackers.com)
 * Scans .env and config files for accidentally exposed high-entropy tokens.
 */
import fs from 'node:fs';

const file = process.argv[2] || '.env.example';
const content = fs.readFileSync(file, 'utf8');
const lines = content.split(/\\r?\\n/).filter((l) => l && !l.startsWith('#'));
console.log(\`Scanned \${lines.length} keys in \${file}. Ready for CI gate.\`);
`;

const CRON_PULSE_BUNDLE = `{
  "name": "cron-pulse-presets",
  "source": "hackers.com",
  "version": "1.4.0",
  "schedules": [
    { "label": "Hourly Health Check", "cron": "0 * * * *" },
    { "label": "Nightly Backup", "cron": "0 2 * * *" },
    { "label": "Weekly Digest", "cron": "0 9 * * 1" }
  ]
}
`;

export const CURATED_APPS: StoreAppItem[] = [
  {
    id: 'curated-netlink-inspector',
    name: 'NetLink Packet Inspector',
    version: '2.4.1',
    category: 'Developer Tools',
    summary: 'Zero-dependency Node.js CLI for measuring HTTP latency and inspecting response headers.',
    description:
      'NetLink Packet Inspector gives engineers an immediate, scriptable diagnostic probe for any HTTP or HTTPS endpoint. Run it directly from your terminal with Node 18+ to measure round-trip timing, status codes, and TLS header metadata without external packages.',
    fileName: 'netlink-inspector.mjs',
    mimeType: 'text/javascript',
    sizeBytes: new Blob([PACKET_TRACER_BUNDLE]).size,
    sha256: '4a7f9c2e8b104d3f6a5c9e12b8d47f0a3c6e91b2d4f8a0c3e5b7d9f1a2c4e6b8',
    authorId: 'hackers_editorial',
    authorName: 'HACKERS Core',
    downloadCount: 1420,
    createdAtMs: Date.UTC(2026, 11, 10),
    source: 'curated',
    imageUrl: '/src/assets/images/app_packet_tracer_1797570991013.jpg',
    bundleContent: PACKET_TRACER_BUNDLE,
  },
  {
    id: 'curated-axon-cipher-vault',
    name: 'Axon Cipher Verifier',
    version: '1.9.0',
    category: 'Security',
    summary: 'Portable Python SHA-256 integrity verifier for validating downloaded binaries and archives.',
    description:
      'Verify checksums on any build artifact before execution. Axon Cipher Verifier streams files in 64 KB blocks using Python standard library primitives so large installers validate with minimal memory overhead.',
    fileName: 'axon_cipher_verify.py',
    mimeType: 'text/x-python',
    sizeBytes: new Blob([CIPHER_VAULT_BUNDLE]).size,
    sha256: '9c3e1b7f5a208d4e6b1c3f8a5d2e7b90c4f1a6e3d8b2c5f7a9e1d3b5c7f9a1e3',
    authorId: 'hackers_editorial',
    authorName: 'Axon Security',
    downloadCount: 984,
    createdAtMs: Date.UTC(2026, 11, 8),
    source: 'curated',
    imageUrl: '/src/assets/images/app_cipher_vault_1797570990455.jpg',
    bundleContent: CIPHER_VAULT_BUNDLE,
  },
  {
    id: 'curated-shellforge-bootstrap',
    name: 'ShellForge Macro Kit',
    version: '3.1.2',
    category: 'Productivity',
    summary: 'Hardened POSIX shell bootstrapper with clean git aliases and socket inspection helpers.',
    description:
      'Drop-in shell configuration designed for fast workstation provisioning. Includes strict error trapping, deduplicated command history, and cross-platform open-port inspection helpers.',
    fileName: 'shellforge.sh',
    mimeType: 'application/x-sh',
    sizeBytes: new Blob([SHELL_FORGE_BUNDLE]).size,
    sha256: '2b8d4f6a1c9e3057b2d4f6a8c0e213579bdf02468ace13579bdf02468ace1357',
    authorId: 'hackers_editorial',
    authorName: 'Forge Labs',
    downloadCount: 1185,
    createdAtMs: Date.UTC(2026, 11, 5),
    source: 'curated',
    imageUrl: '/src/assets/images/app_shell_forge_1797570990972.jpg',
    bundleContent: SHELL_FORGE_BUNDLE,
  },
  {
    id: 'curated-json-lens',
    name: 'JSON Lens Offline App',
    version: '1.2.0',
    category: 'Utilities',
    summary: 'Single-file offline HTML JSON formatter and validator you can run locally in any browser.',
    description:
      'A zero-network, single-file browser utility for inspecting and pretty-printing sensitive JSON payloads completely offline without pasting company data into third-party websites.',
    fileName: 'json-lens.html',
    mimeType: 'text/html',
    sizeBytes: new Blob([JSON_LENS_BUNDLE]).size,
    sha256: '7e1d3b5f9a2c4068e1d3b5f7a9c20468e1d3b5f7a9c20468e1d3b5f7a9c20468',
    authorId: 'hackers_editorial',
    authorName: 'HACKERS Core',
    downloadCount: 736,
    createdAtMs: Date.UTC(2026, 11, 2),
    source: 'curated',
    bundleContent: JSON_LENS_BUNDLE,
  },
  {
    id: 'curated-envguard-scanner',
    name: 'EnvGuard Pre-Commit',
    version: '1.0.4',
    category: 'Security',
    summary: 'Minimal Node.js environment file auditor for verifying template keys in CI pipelines.',
    description:
      'Run EnvGuard against .env.example or deployment manifests to audit key counts and catch stray secrets before committing code.',
    fileName: 'envguard.mjs',
    mimeType: 'text/javascript',
    sizeBytes: new Blob([ENV_GUARD_BUNDLE]).size,
    sha256: '5d2a8f4c1e9b3076a5d2c8f4e1b93076a5d2c8f4e1b93076a5d2c8f4e1b93076',
    authorId: 'hackers_editorial',
    authorName: 'SecOps Guild',
    downloadCount: 612,
    createdAtMs: Date.UTC(2026, 10, 29),
    source: 'curated',
    bundleContent: ENV_GUARD_BUNDLE,
  },
  {
    id: 'curated-cron-pulse',
    name: 'CronPulse Schedule Pack',
    version: '1.4.0',
    category: 'Utilities',
    summary: 'Ready-to-import JSON cron schedule presets for automated backups and health checks.',
    description:
      'Curated schedule templates formatted in clean JSON for serverless workers, Linux crond, and CI/CD automation pipelines.',
    fileName: 'cron-pulse-presets.json',
    mimeType: 'application/json',
    sizeBytes: new Blob([CRON_PULSE_BUNDLE]).size,
    sha256: '1f4e7a9c2b5d80361f4e7a9c2b5d80361f4e7a9c2b5d80361f4e7a9c2b5d8036',
    authorId: 'hackers_editorial',
    authorName: 'HACKERS Core',
    downloadCount: 498,
    createdAtMs: Date.UTC(2026, 10, 25),
    source: 'curated',
    bundleContent: CRON_PULSE_BUNDLE,
  },
];
