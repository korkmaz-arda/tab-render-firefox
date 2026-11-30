// ESLint, run in CI only (no Node locally). The add-on's scripts share one global scope
// (background page, popup, test page), so each file's top-level names are globals for the others.
import { readdirSync, readFileSync } from 'node:fs';
import js from '@eslint/js';
import globals from 'globals';

const ignores = ['lib/', 'dist/', 'node_modules/', 'tests/fixtures/', 'tests/lib/'];
const shared = {};
for (const f of readdirSync('.', { recursive: true })) {
  if (!f.endsWith('.js') || ignores.some(d => f.startsWith(d))) continue;
  for (const [, fn, v] of readFileSync(f, 'utf8').matchAll(/^(?:async )?function (\w+)|^(?:const|let) (\w+)/gm))
    shared[fn ?? v] = 'writable';
}
const libs = ['marked', 'markedAlert', 'markedKatex', 'hljs', 'DOMPurify', 'katex', 'mermaid', 'QUnit', 'E2E'];

export default [
  { ignores },
  js.configs.recommended,
  {
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser, ...globals.webextensions, ...shared, ...Object.fromEntries(libs.map(l => [l, 'readonly'])) },
    },
    rules: {
      'no-redeclare': ['error', { builtinGlobals: false }], // shared names are declared in their own file
      'no-unused-vars': ['error', { vars: 'local' }],      // top-level names are used by other files
    },
  },
  { files: ['eslint.config.mjs'], languageOptions: { sourceType: 'module', globals: globals.node } },
];
