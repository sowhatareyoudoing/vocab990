import {defineConfig} from "vite";
import {fileURLToPath} from "node:url";
import {assertPackage} from "./src/slice/content.mjs";
export default defineConfig(({mode})=>{
  assertPackage(mode==="release"?"release":"synthetic-test");
  return {build:{rollupOptions:{input:Object.fromEntries(["index","integration","slice","fixture-slice"].map(x=>[x,fileURLToPath(new URL("./"+x+".html",import.meta.url))]))}}};
});
