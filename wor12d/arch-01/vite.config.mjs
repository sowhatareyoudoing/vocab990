import {defineConfig} from "vite";
import {fileURLToPath} from "node:url";
import {assertPackage} from "./src/slice/content.mjs";
import {assertPackage as assertCorePackage} from "./src/core-loop/content.mjs";
export default defineConfig(async ({mode,command})=>{
  assertCorePackage(mode==="release"?"release":"synthetic-test");
  assertPackage(mode==="release"?"release":"synthetic-test");
  const plugins=[];
  if(command==="serve"&&process.env.WOR12D_ARCH05_DB){
    const {arch05Local}=await import("./arch05-local.mjs");
    plugins.push(arch05Local({path:process.env.WOR12D_ARCH05_DB,mode:process.env.WOR12D_ARCH05_MODE}));
  }
  return {plugins,build:{rollupOptions:{input:Object.fromEntries(["index","integration","slice","fixture-slice","core-loop"].map(x=>[x,fileURLToPath(new URL("./"+x+".html",import.meta.url))]))}}};
});
