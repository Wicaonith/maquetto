// Écrit les notes d'une version d'après les sujets des commits posés depuis la précédente :
//   node tools/notes-release.js v1.1.0 > notes.md
'use strict';
const { execFileSync } = require('child_process');
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();

const version = process.argv[2], depot = 'https://github.com/' + (process.env.GITHUB_REPOSITORY || 'Wicaonith/maquetto');
if (!/^v\d+\.\d+\.\d+$/.test(version || '')) {
  console.error('Usage : node tools/notes-release.js vX.Y.Z');
  process.exit(1);
}
const avant = git('describe', '--tags', '--abbrev=0', '--match', 'v*');
const sujets = git('log', '--reverse', '--format=%s', avant + '..HEAD').split('\n').filter(Boolean);
if (!sujets.length) {
  console.error('Rien de nouveau depuis ' + avant + ' : pas de version à publier.');
  process.exit(1);
}

// seuls les changements qu'un utilisateur peut voir sont repris ; les autres restent dans le lien de comparaison
const rubriques = [['feat', 'Nouveautés'], ['fix', 'Corrections'], ['perf', 'Plus rapide']];
const lignes = [];
for (const [type, titre] of rubriques) {
  const pris = sujets.map((s) => s.match(/^(\w+)(?:\([^)]*\))?!?:\s*(.+)$/)).filter((m) => m && m[1] === type);
  if (pris.length) lignes.push('## ' + titre, '', ...pris.map((m) => '- ' + m[2][0].toUpperCase() + m[2].slice(1)), '');
}
if (!lignes.length) lignes.push('Pas de changement visible dans cette version.', '');

console.log(lignes.concat(
  '## Télécharger', '',
  'Prenez **`Maquetto.exe`** ci-dessous et double-cliquez dessus : rien à installer (Windows 64 bits). Pour mettre à jour, remplacez',
  'l’ancien fichier : vos plans et vos meubles sont conservés. Le programme n’est pas signé : au premier lancement, Windows peut demander',
  'une confirmation (« Informations complémentaires », puis « Exécuter quand même »).', '',
  '[Tous les changements depuis ' + avant + '](' + depot + '/compare/' + avant + '...' + version + ')'
).join('\n'));
