module.exports = {
    root: true,
    env: { browser: true, es2022: true },
    parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    extends: 'eslint:recommended',
    rules: {
        'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
        'no-empty': ['error', { allowEmptyCatch: true }]
    },
    overrides: [
        {
            files: ['tools/**/*.mjs', 'tests/**/*.mjs', '.eslintrc.cjs'],
            env: { node: true }
        }
    ]
};
