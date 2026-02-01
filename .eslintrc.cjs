module.exports = {
  root: true,
  ignorePatterns: ['node_modules/', 'dist/', 'build/', '.turbo/'],
  overrides: [
    {
      files: ['*.ts', '*.tsx'],
      extends: ['./packages/config/eslint-base.cjs'],
      parserOptions: {
        project: [
          './apps/*/tsconfig.json',
          './packages/*/tsconfig.json',
        ],
        tsconfigRootDir: __dirname,
      },
    },
    {
      files: ['*.js', '*.cjs'],
      env: {
        node: true,
      },
    },
  ],
};
