module.exports = {
  extends: ['../../packages/config/eslint-react.cjs'],
  parserOptions: {
    project: './tsconfig.json',
    tsconfigRootDir: __dirname,
  },
  ignorePatterns: ['vite.config.ts'],
};
