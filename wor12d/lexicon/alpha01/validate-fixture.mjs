// ALPHA-01 internal build-time fixture guard; not runtime authorization or a production importer.
import {createHash} from 'node:crypto';
export const ALPHA_FIXTURE_SHA256='72b853a45ebd1e4ea40293e2edb89d2da2c1886f7ad496db773a7d7ed3c9dabd';
export const ALPHA_PARTITION='alpha01-test-only-v1';
export function validateAlphaFixture(bytes,{mode,partition}={}){
 if(mode!=='synthetic-test')throw Error('release-packaging-HOLD');
 if(partition!==ALPHA_PARTITION)throw Error('alpha-partition-required');
 if(!(bytes instanceof Uint8Array)||bytes.byteLength!==4010||createHash('sha256').update(bytes).digest('hex')!==ALPHA_FIXTURE_SHA256)throw Error('alpha-fixture-digest');
 const x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(x.mode!=='synthetic-test'||x.partition!==ALPHA_PARTITION||x.releaseEligible!==false||x.commercialRights!=='HOLD'||x.independentHuman!=='NOT_RUN'||x.records.length!==13||x.records.some(c=>c.status!=='SYNTHETIC_TEST'))throw Error('alpha-fixture-status');
 return x;
}
