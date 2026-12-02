import nx from '@nx/eslint-plugin';

const platformModules = [
  'react',
  'react-dom',
  'react-native',
  'next',
  'next/*',
  'expo',
  'expo-*',
  '@expo/*',
  '@react-native-async-storage/*',
];

/** Constitution II: game rules never talk to the backend directly. */
const backendModules = ['@supabase/*'];

/**
 * Constitution I + II: shared libraries stay strict and platform-agnostic.
 * Applied from each library's own eslint.config.mjs (file globs resolve per project).
 */
function sharedLibRules(restricted) {
  return [
    {
      files: ['**/*.ts', '**/*.tsx'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: restricted,
                message: 'Shared libraries must not depend on UI frameworks or platform APIs.',
              },
            ],
          },
        ],
        'no-restricted-globals': [
          'error',
          { name: 'window', message: 'No DOM in shared libraries.' },
          { name: 'document', message: 'No DOM in shared libraries.' },
          { name: 'localStorage', message: 'Inject storage through a port.' },
          { name: 'navigator', message: 'No platform APIs in shared libraries.' },
        ],
        '@typescript-eslint/no-explicit-any': 'error',
        '@typescript-eslint/ban-ts-comment': 'error',
        '@typescript-eslint/no-non-null-assertion': 'error',
      },
    },
    {
      // Tests read deep into known state; `!` keeps them short.
      files: ['**/__tests__/**/*.ts', '**/*.spec.ts'],
      rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
    },
  ];
}

export const sharedLibConfig = sharedLibRules([...platformModules, ...backendModules]);

/** `battle-client` may use Supabase but still no UI frameworks or platform APIs. */
export const sharedClientLibConfig = sharedLibRules(platformModules);

/** Game rules must not read the clock or global randomness directly (inject them). */
export const gameCoreConfig = [
  {
    files: ['src/**/*.ts'],
    ignores: ['src/**/*.spec.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'Pass `now` in on events.' },
        { object: 'Math', property: 'random', message: 'Use the injected Rng.' },
      ],
    },
  },
];

/** Supabase is reached only through `battle-client` (apps) or the `supabase/` backend (plan.md). */
const supabaseOnlyInClient = {
  files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
  ignores: ['libs/battle-client/**', 'supabase/**'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['@supabase/*'],
            message: 'Use @flag-rumble/battle-client instead of importing Supabase directly.',
          },
        ],
      },
    ],
  },
};

const eslintConfig = [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/dist',
      '**/out-tsc',
      '**/.next',
      '**/.expo',
      '**/vitest.config.*.timestamp*',
      '**/next-env.d.ts',
      'apps/web/public/**',
      'supabase/functions/_shared/game-core.js',
    ],
  },
  supabaseOnlyInClient,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          depConstraints: [
            { sourceTag: 'type:app', onlyDependOnLibsWithTags: ['scope:shared'] },
            { sourceTag: 'type:e2e', onlyDependOnLibsWithTags: ['scope:shared'] },
            { sourceTag: 'type:core', onlyDependOnLibsWithTags: ['type:data'] },
            { sourceTag: 'type:client', onlyDependOnLibsWithTags: ['type:core', 'type:data'] },
            { sourceTag: 'type:backend', onlyDependOnLibsWithTags: ['type:core', 'type:data'] },
            { sourceTag: 'type:data', onlyDependOnLibsWithTags: [] },
            { sourceTag: 'type:copy', onlyDependOnLibsWithTags: [] },
            { sourceTag: 'scope:shared', notDependOnLibsWithTags: ['scope:web', 'scope:mobile'] },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
