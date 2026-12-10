import base from "../vite.config.mjs";
import {fileURLToPath} from "node:url";
export default {...base, build:{...base.build,outDir:"device-dist",rollupOptions:{input:fileURLToPath(new URL("../manual.html",import.meta.url))}}};
