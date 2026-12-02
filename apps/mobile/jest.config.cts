/// <reference types="jest" />
/// <reference types="node" />
module.exports = {
  displayName: 'mobile',
  preset: 'jest-expo',
  moduleFileExtensions: ['ts', 'js', 'html', 'tsx', 'jsx'],
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  moduleNameMapper: {
    '[.]svg$': '<rootDir>/src/svg-mock.js',
    '^@flag-rumble/(game-core|flag-data|kid-copy)$': '<rootDir>/../../libs/$1/src/index.ts',
  },
  transform: {
    '[.][jt]sx?$': [
      'babel-jest',
      {
        configFile: __dirname + '/.babelrc.js',
      },
    ],
    '^.+[.](bmp|gif|jpg|jpeg|mp4|png|psd|svg|webp|ttf|otf|m4v|mov|mp4|mpeg|mpg|webm|aac|aiff|caf|m4a|mp3|wav|html|pdf|obj)$': require.resolve(
      'jest-expo/src/preset/assetFileTransformer.js'
    ),
  },
  // decode-uri-component@0.5 (pnpm override, #5) is ESM-only and is loaded by
  // expo-router's query-string, so Jest must transform it like expo packages.
  transformIgnorePatterns: require('jest-expo/jest-preset').transformIgnorePatterns.map(
    (pattern: string, i: number) =>
      i === 0 ? pattern.replace('(?!(.pnpm|', '(?!(.pnpm|decode-uri-component|') : pattern
  ),
  coverageDirectory: '../../coverage/apps/mobile'
};