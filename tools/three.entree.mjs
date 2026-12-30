// Ce que Maquetto prend dans three.js. « npm run three » en fait vendor/three.bundle.js, que la page charge comme un script ordinaire.
// La recette écarte tsconfig.json (--tsconfig-raw={}) : il ne sert qu'à vérifier les types, et esbuild y lirait de quoi changer le fichier.
export * from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
