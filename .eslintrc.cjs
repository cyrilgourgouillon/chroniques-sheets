const { existsSync, readdirSync } = require('node:fs');

const projectsOf = (folder) => readdirSync(`${__dirname}/${folder}`).map((name) => `${folder}/${name}`);
const APPS = projectsOf('apps');
const WITH_PACKAGE = [...APPS, ...projectsOf('packages')].filter((project) => existsSync(`${__dirname}/${project}/package.json`));

module.exports = {
  root: true,
  // Ambient class signatures have no bodies for ESLint 8 to walk. Checked by tsc.
  ignorePatterns: ['apps/obsidian-*/src/obsidian.d.ts'],
  env: {
    browser: true,
    es2022: true,
    node: true,
  },
  parser: '@babel/eslint-parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: {
      jsx: true,
    },
    requireConfigFile: false,
    babelOptions: {
      plugins: [['@babel/plugin-syntax-typescript', {
        allExtensions: true,
        isTSX: true,
      }]],
    },
  },
  extends: [
    'airbnb',
    'airbnb/hooks',
  ],
  settings: {
    react: {
      version: 'detect',
    },
    'import/resolver': {
      typescript: true,
      node: {
        extensions: ['.js', '.jsx', '.ts', '.tsx'],
      },
    },
  },
  rules: {
    // Cross-workspace imports must go through the package exports.
    'import/no-relative-packages': 'error',
    'import/no-restricted-paths': ['error', {
      zones: [
        { target: './packages', from: './apps' },
        // Read from the folder: a new application is kept apart from the others at once.
        ...APPS.map((app) => ({ target: `./${app}`, from: APPS.filter((other) => other !== app).map((other) => `./${other}`) })),
        // The plugins go without React.
        { target: './apps/obsidian-dice', from: './packages/dice-react' },
        { target: './apps/obsidian-portraits', from: './packages/portrait/src/editor' },
        { target: './packages/common', from: ['./packages/ui', './packages/portrait', './packages/dice-core', './packages/dice-3d', './packages/dice-react'] },
        { target: './packages/ui', from: ['./packages/portrait', './packages/dice-core', './packages/dice-3d', './packages/dice-react'] },
        // Portraits and dice know nothing of each other. The drawing has no React: only the editor does.
        { target: './packages/portrait', from: ['./packages/dice-core', './packages/dice-3d', './packages/dice-react'] },
        { target: './packages/portrait/src/!(editor)/**', from: './packages/portrait/src/editor' },
        { target: './packages/dice-core', from: ['./packages/ui', './packages/portrait', './packages/dice-3d', './packages/dice-react'] },
        { target: './packages/dice-3d', from: ['./packages/ui', './packages/portrait', './packages/dice-react'] },
        { target: './packages/dice-react', from: './packages/portrait' },
      ],
    }],
    'import/extensions': ['error', 'ignorePackages', {
      js: 'never',
      jsx: 'never',
      ts: 'never',
      tsx: 'never',
    }],
    'react/prop-types': 'off',
    'react/react-in-jsx-scope': 'off',
    'max-len': 'off',
    'import/prefer-default-export': 'off',
    'react/jsx-props-no-spreading': 'off',
    'react/no-array-index-key': 'off',
    'no-console': ['error', { allow: ['info', 'warn', 'error'] }],
    'no-plusplus': ['error', { allowForLoopAfterthoughts: true }],
    'no-restricted-syntax': ['error',
      {
        selector: 'ForInStatement',
        message: 'for...in loops iterate over the prototype chain.',
      },
      {
        selector: 'WithStatement',
        message: 'with is disallowed in strict mode.',
      },
    ],
    'jsx-a11y/label-has-associated-control': ['error', {
      controlComponents: ['Checkbox', 'TextField', 'TextAreaField', 'SelectField', 'CombatIncludeCheckbox'],
    }],
  },
  overrides: [
    {
      // Obsidian supplies this module at runtime.
      files: ['apps/obsidian-*/src/*.ts'],
      rules: { 'import/no-unresolved': ['error', { ignore: ['^obsidian$'] }] },
    },
    {
      // build configuration and tests only run with the dev dependencies installed
      files: ['**/vite.config.ts', '**/*.test.ts', '**/*.test.tsx', 'apps/sheets/src/test/**'],
      rules: {
        'import/no-extraneous-dependencies': ['error', {
          devDependencies: true,
          packageDir: [__dirname, ...WITH_PACKAGE],
        }],
      },
    },
    {
      files: ['**/*.{ts,tsx}'],
      rules: {
        'no-undef': 'off',
        'no-unused-vars': 'off',
        'react/jsx-filename-extension': ['error', {
          extensions: ['.tsx'],
        }],
        'react/require-default-props': 'off',
      },
    },
  ],
};
