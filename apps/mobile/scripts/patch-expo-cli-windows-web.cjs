/**
 * Expo CLI (@expo/cli) bug on Windows + pnpm: `ManifestMiddleware.resolveMainModuleName`
 * returns a path with backslashes; `createBundleUrlPath` then emits `%5C` in the script URL,
 * Metro returns 404 / JSON — white screen on `expo start --web`.
 *
 * Upstream already normalizes via `convertPathToModuleSpecifier` in the standalone helper
 * but the class method omits it. This patch aligns both code paths.
 *
 * Safe on all OS: converting `\` → `/` is a no-op on Unix.
 */
/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..', '..', '..');
const pnpmDir = path.join(repoRoot, 'node_modules', '.pnpm');

/** Class method `resolveMainModuleName` only (not the module-level helper at line ~141). */
const NEEDLE = `        if (this.options.isNativeWebpack) {
            entryPoint = "index.js";
        }
        return (0, _url1.stripExtension)(entryPoint, "js");`;
const REPLACEMENT = `        if (this.options.isNativeWebpack) {
            entryPoint = "index.js";
        }
        return (0, _metroOptions.convertPathToModuleSpecifier)((0, _url1.stripExtension)(entryPoint, "js"));`;

function patchFile(file) {
  let s = fs.readFileSync(file, 'utf8');
  if (s.includes(REPLACEMENT)) {
    return 'already';
  }
  if (!s.includes(NEEDLE)) {
    return 'missing';
  }
  fs.writeFileSync(file, s.replace(NEEDLE, REPLACEMENT), 'utf8');
  return 'ok';
}

function main() {
  if (!fs.existsSync(pnpmDir)) {
    console.log('[patch-expo-cli-windows-web] no root node_modules/.pnpm, skip');
    return;
  }
  const dirs = fs.readdirSync(pnpmDir).filter((d) => d.startsWith('@expo+cli@'));
  let any = false;
  for (const d of dirs) {
    const file = path.join(
      pnpmDir,
      d,
      'node_modules',
      '@expo',
      'cli',
      'build',
      'src',
      'start',
      'server',
      'middleware',
      'ManifestMiddleware.js',
    );
    if (!fs.existsSync(file)) continue;
    any = true;
    const status = patchFile(file);
    if (status === 'ok') {
      console.log('[patch-expo-cli-windows-web] patched', file);
    } else if (status === 'already') {
      console.log('[patch-expo-cli-windows-web] already patched', file);
    } else {
      console.warn('[patch-expo-cli-windows-web] expected pattern not found (CLI upgraded?):', file);
    }
  }
  if (!any) {
    console.log('[patch-expo-cli-windows-web] no @expo/cli in .pnpm, skip');
  }
}

main();
