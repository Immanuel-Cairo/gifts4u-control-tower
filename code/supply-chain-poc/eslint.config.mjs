import js from '@eslint/js';
import globals from 'globals';
export default [
  {ignores:['node_modules/','test-results/','playwright-report/']},
  js.configs.recommended,
  {files:['**/*.mjs'],languageOptions:{globals:globals.node},rules:{'no-unused-vars':['error',{argsIgnorePattern:'^_',ignoreRestSiblings:true}]}},
  {files:['public/control-tower.js'],languageOptions:{globals:globals.browser}},
  {files:['browser/*.mjs'],languageOptions:{globals:globals.browser},rules:{'no-empty-pattern':'off'}}
];
