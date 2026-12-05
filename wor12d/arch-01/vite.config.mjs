import {defineConfig} from "vite";
import {fileURLToPath} from "node:url";
import {assertPackage} from "./src/slice/content.mjs";
import {assertPackage as assertCorePackage} from "./src/core-loop/content.mjs";
export default defineConfig(({mode})=>{
  assertCorePackage(mode==="release"?"release":"synthetic-test");
  assertPackage(mode==="release"?"release":"synthetic-test");
  return {build:{rollupOptions:{input:Object.fromEntries(["index","integration","slice","fixture-slice","core-loop","blender-spike"].map(x=>[x,fileURLToPath(new URL("./"+x+".html",import.meta.url))]))}}};
});
