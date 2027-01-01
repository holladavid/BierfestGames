module.exports = {
    root: true,
    env: { browser: true, es2022: true },
    parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    extends: 'eslint:recommended',
    rules: {
        'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
        'no-empty': ['error', { allowEmptyCatch: true }],
        'no-console': ['error', { allow: ['warn', 'error'] }] // the players' browsers do not need a diary
    },
    overrides: [
        { files: ['sw.js'], env: { browser: false, serviceworker: true }, parserOptions: { sourceType: 'script' } },
        {
            files: ['tools/**/*.mjs', 'tests/**/*.mjs', '.eslintrc.cjs'],
            env: { node: true },
            rules: { 'no-console': 'off' }
        }
    ]
};
