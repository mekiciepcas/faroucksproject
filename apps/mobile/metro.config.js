const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');
const packagesRoot = path.join(monorepoRoot, 'packages');

const config = getDefaultConfig(projectRoot);
// Watch only workspace packages — not the full monorepo root — so Metro does not
// traverse apps/web/.next while Next.js is creating/removing server chunks (ENOENT on watch).
config.watchFolders = [packagesRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];
config.resolver.disableHierarchicalLookup = true;
config.resolver.blockList = [
  /[\\/]apps[\\/]web[\\/]\.next[\\/]/,
  /[\\/]apps[\\/]api[\\/]dist[\\/]/,
  /[\\/]\.turbo[\\/]/,
];

module.exports = config;
