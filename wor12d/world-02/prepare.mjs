// Generate test-only access to the pinned kernel. Never patch the source.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const b=readFileSync(new URL('../world-01/engine.mjs',import.meta.url));
const sha=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
if(sha!=='f208eaf0d58086ff2ca9fa2dda67a84b1ff49705')throw Error('world-pin-mismatch');
writeFileSync(new URL('./kernel.generated.mjs',import.meta.url),Buffer.concat([b,Buffer.from('\nexport {normalizeCommand,normalizeEvent,transition,equal};\n')]));
