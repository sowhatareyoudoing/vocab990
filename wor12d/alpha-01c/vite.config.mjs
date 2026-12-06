import {fileURLToPath} from 'node:url';
const at=p=>fileURLToPath(new URL('../arch-01/node_modules/three/'+p,import.meta.url));
export default {base:'./',resolve:{alias:[{find:/^three\/addons\//,replacement:at('examples/jsm/')},{find:'three',replacement:at('build/three.module.js')}]},build:{target:'es2022',outDir:'dist',emptyOutDir:true}};
