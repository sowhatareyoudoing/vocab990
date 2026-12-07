import {buildCatalog} from "../core/domain.mjs";
import fixture from "../lexicon/web-preview01/fixture.json" with {type:"json"};
if(fixture.profile!=="pwa-preview-numerals-v1"||fixture.partition!=="web-preview01-numerals-memory-v1"||fixture.externalHosting!=="HOLD"||fixture.releaseEligible!==false||fixture.records.length!==12)throw Error("preview-fixture-pin");
export const FIXTURES=Object.freeze(fixture.records.map(c=>Object.freeze({...c})));
export const catalog=buildCatalog(FIXTURES.map(({prompt,answer,status,...c})=>c));
