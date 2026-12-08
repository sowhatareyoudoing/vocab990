import {createBrowserSampler,allowedOrigin} from "./host.mjs";
if(!allowedOrigin())throw Error("isolated");
const sampler=createBrowserSampler(),out=document.getElementById("sample");
document.getElementById("read").onclick=()=>{out.textContent=JSON.stringify({sample:sampler.read(),status:sampler.status()},null,2)};
window.deviceProbe=Object.freeze({read:sampler.read,status:sampler.status});
