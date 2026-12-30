// Règles de vérification du code : npm run lint
'use strict';
const js = require('@eslint/js'), globals = require('globals');

const regles = {
  ...js.configs.recommended.rules,
  'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
  'no-var': 'error',
  'prefer-const': ['error', { destructuring: 'all' }],
  eqeqeq: ['error', 'always', { null: 'ignore' }],
  'no-implicit-globals': 'error',
  strict: ['error', 'safe'],
  // les erreurs relancées sont des messages pour l'utilisateur : la cause technique n'y a pas sa place
  'preserve-caught-error': 'off',
};

// garde-fous du code de l'application : une fonction reste courte et peu ramifiée. Les tests et les outils, longs par nature, n'y sont pas tenus
const mesure = {
  complexity: ['error', 15],
  'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true, IIFEs: false }],
  'max-depth': ['error', 4],
};

module.exports = [
  { ignores: ['node_modules/', 'vendor/', 'dist/', 'SAVE/', 'rendus/', 'prive/', 'js/cle-protegee.js'] },
  // la page : scripts classiques, qui se partagent window.S3D
  { files: ['js/**/*.js'], languageOptions: { sourceType: 'script', globals: globals.browser }, rules: regles },
  // partagé avec le serveur et l'application, qui le chargent par require
  { files: ['js/meuble-photo.js'], languageOptions: { globals: { module: 'readonly' } } },
  { files: ['js/ui-photo.js'], languageOptions: { globals: { S3D_PHOTO: 'readonly' } } },
  { files: ['lib/**/*.js', 'app/**/*.js', 'tools/**/*.js', 'test/**/*.js', 'server.js', 'eslint.config.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node }, rules: regles },
  { files: ['js/**/*.js', 'lib/**/*.js', 'app/**/*.js', 'server.js'], rules: mesure },
  // fonctions jouées dans la page
  { files: ['app/preload.js', 'tools/essai-app.js'], languageOptions: { globals: globals.browser } },
];
