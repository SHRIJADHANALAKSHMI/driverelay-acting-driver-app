const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// The directory of this Expo app
const projectRoot = __dirname;
// The root of the pnpm monorepo (two levels up: apps/mobile -> apps -> root)
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// 1. Watch all files in the monorepo so Metro can resolve workspace packages
//    Also include the pnpm virtual store so symlinked packages are fully visible.
config.watchFolders = [
  workspaceRoot,
  path.resolve(workspaceRoot, 'node_modules/.pnpm'),
];

// 2. Let Metro know where to resolve packages and in what order.
//    Local node_modules first, then the hoisted workspace root node_modules.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// 3. Disable hierarchical lookup so Metro only uses the explicit paths above.
config.resolver.disableHierarchicalLookup = true;

// 4. CRITICAL FIX for pnpm virtual store:
//    pnpm stores expo at: node_modules/.pnpm/expo@VERSION/node_modules/expo/
//    When Metro follows the symlink, AppEntry.js resolves '../../App' relative
//    to the virtual store path — not our project root — so it finds nothing.
//
//    This custom resolver intercepts that specific broken import and redirects
//    it directly to App.tsx in our project, no matter where Metro found AppEntry.js.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const isFromAppEntry =
    context.originModulePath.includes('expo/AppEntry') ||
    context.originModulePath.includes('expo\\AppEntry');

  if (isFromAppEntry && (moduleName === '../../App' || moduleName === '../App')) {
    // Redirect to the correct App.tsx in the mobile project root
    return {
      filePath: path.resolve(projectRoot, 'App.tsx'),
      type: 'sourceFile',
    };
  }

  // Fall through to default resolution for everything else
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
