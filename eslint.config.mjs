import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config({ ignores: ['build/**'] }, js.configs.recommended, ...tseslint.configs.recommended, {
  languageOptions: {
    globals: globals.node,
  },
  rules: {
    curly: ['error', 'all'],
  },
});
