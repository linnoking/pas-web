#!/usr/bin/env node
/**
 * Scans the built Next.js client bundle (.next/static) for accidental leaks
 * of server-only secrets, service role keys, or internal ML upstream URLs.
 *
 * Usage:
 *   npm run build
 *   node scripts/check-client-bundle-secrets.mjs
 */

import fs from "node:fs";
import path from "node:path";

const STATIC_DIR = path.resolve(process.cwd(), ".next", "static");

const FORBIDDEN_PATTERNS = [
  { name: "Supabase secret key prefix", regex: /sb_secret_[A-Za-z0-9_-]{8,}/g },
  { name: "SUPABASE_SERVICE_ROLE_KEY env reference", regex: /SUPABASE_SERVICE_ROLE_KEY/g },
  { name: "SUPABASE_SECRET_KEY env reference", regex: /SUPABASE_SECRET_KEY/g },
  { name: "ML_API_BASE_URL env reference", regex: /ML_API_BASE_URL/g },
  { name: "Server-only Render ML upstream URL", regex: /pas-ml-api\.onrender\.com/gi },
  { name: "JWT service_role claim", regex: /"role"\s*:\s*"service_role"/g },
  {
    name: "Private key PEM block",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
  },
];

const SCANNABLE_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".css", ".json", ".map"]);

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(fullPath));
    } else if (SCANNABLE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      results.push(fullPath);
    }
  }
  return results;
}

if (!fs.existsSync(STATIC_DIR)) {
  console.error(
    `ERROR: Directory not found: ${STATIC_DIR}\nJalankan 'npm run build' terlebih dahulu sebelum scan bundle klien.`,
  );
  process.exit(2);
}

const files = walk(STATIC_DIR);
let totalBytes = 0;
const findings = [];

for (const file of files) {
  const content = fs.readFileSync(file, "utf8");
  totalBytes += Buffer.byteLength(content, "utf8");
  const relativePath = path.relative(process.cwd(), file);

  for (const pattern of FORBIDDEN_PATTERNS) {
    pattern.regex.lastIndex = 0;
    const match = pattern.regex.exec(content);
    if (match) {
      findings.push({
        file: relativePath,
        rule: pattern.name,
        snippet: match[0].slice(0, 60),
      });
    }
  }
}

console.log(
  `Scanned ${files.length} client bundle files (${(totalBytes / 1024).toFixed(1)} KiB) in .next/static`,
);

if (findings.length > 0) {
  console.error(`FAIL: Found ${findings.length} forbidden secret/upstream pattern(s) in client bundle:`);
  for (const finding of findings) {
    console.error(`  - [${finding.rule}] ${finding.file}: "${finding.snippet}"`);
  }
  process.exit(1);
}

console.log("PASS: 0 server secrets, service-role keys, or ML upstream URLs found in client bundle.");
