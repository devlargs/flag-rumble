import playwright from 'eslint-plugin-playwright';
import baseConfig from '../../eslint.config.mjs';

const eslintConfig = [
  playwright.configs['flat/recommended'],
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.js'],
    rules: {
      // Round loops branch on purpose (e.g. "miss question 3, time out question 6").
      'playwright/no-conditional-in-test': 'off',
      'playwright/no-conditional-expect': 'off',
    },
  },
];

export default eslintConfig;
