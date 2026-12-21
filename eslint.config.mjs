import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import nextPlugin from '@next/eslint-plugin-next';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/out/**',
      '**/dist/**',
      '**/.wrangler/**',
      '**/test-results/**',
      '**/playwright-report/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  // --- Engine purity (see ENGINE_GUIDE.md): core + engines are plain, deterministic TypeScript ---
  {
    files: [
      'packages/core/src/**/*.ts',
      'packages/engine-*/src/**/*.ts',
      'apps/web/src/games/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Use createRng(seed) from @mindorio/core: games must be deterministic.',
        },
      ],
    },
  },
  {
    files: ['packages/core/src/**/*.ts', 'packages/engine-*/src/**/*.ts'],
    ignores: ['**/*.test.ts', 'packages/core/src/storage.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'localStorage', 'sessionStorage', 'navigator', 'location'].map(
          (name) => ({
            name,
            message:
              'Engines and core are DOM-free. Browser access belongs in apps/web (or core/storage.ts).',
          }),
        ),
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react-dom',
                'react/*',
                'next',
                'next/*',
                'next-intl',
                '@mindorio/ui',
              ],
              message: 'Engines and core must not depend on React/Next/UI.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['packages/engine-*/src/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Use createRng(seed) from @mindorio/core: games must be deterministic.',
        },
        {
          object: 'Date',
          property: 'now',
          message: 'Engines must not read the clock: pass time/seed in through create()/apply().',
        },
        { object: 'performance', property: 'now', message: 'Engines must not read the clock.' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date']",
          message: 'Engines must not read the clock.',
        },
      ],
    },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    plugins: { '@next/next': nextPlugin },
    settings: { next: { rootDir: 'apps/web' } },
    rules: {
      ...nextPlugin.configs['core-web-vitals'].rules,
      // Deliberate: plain <a> links keep the static pages zero-JS and fully crawlable (no router prefetch bundle).
      '@next/next/no-html-link-for-pages': 'off',
    },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } },
  },
  {
    files: [
      '**/scripts/**/*.{ts,mjs}',
      'lighthouse-reports/*.mjs',
      '**/*.config.{ts,mjs}',
      '**/e2e/**/*.ts',
    ],
    rules: { 'no-console': 'off' },
  },
);
