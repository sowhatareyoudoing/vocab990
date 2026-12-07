import {defineConfig} from "../arch-01/node_modules/vite/dist/node/index.js";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL(".",import.meta.url));
export default defineConfig(({mode})=>{const entry=mode==="owner-test"?"test.html":mode==="lex-pilot"?"lex.html":"index.html";return {root,base:"./",build:{target:"es2022",outDir:"dist-"+mode,emptyOutDir:true,rollupOptions:{input:root+entry}}};});
