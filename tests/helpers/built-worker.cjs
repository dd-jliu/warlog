// Loaded by Node's createRequire so this import uses Node's ESM loader, not Vite's
// source transformer. Keep the import asynchronous: Vitest can enforce the hook
// timeout, and the built Worker retains its production ESM semantics.
module.exports = () => import('../../dist/server/index.js')
