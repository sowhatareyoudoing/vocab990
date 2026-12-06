import {clone,host} from "./host.mjs";
if(typeof globalThis.structuredClone!=="function")globalThis.structuredClone=clone;
globalThis.Buffer={byteLength(v,encoding){if(typeof v!=="string"||encoding!=="utf8")throw Error("buffer-input");return host("length",{text:v});},from(){throw Error("revision-signatures-not-supported");}};
