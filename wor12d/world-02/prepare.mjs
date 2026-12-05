// Generate test-only access to the pinned kernel. Never patch the source.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const b=execFileSync('git',['cat-file','blob','f208eaf0d58086ff2ca9fa2dda67a84b1ff49705']);
const working=readFileSync(new URL('../world-01/engine.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n');
if(working!==b.toString('utf8'))throw Error('world-working-copy-mismatch');
const sha=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
if(sha!=='f208eaf0d58086ff2ca9fa2dda67a84b1ff49705')throw Error('world-pin-mismatch');
writeFileSync(new URL('./kernel.generated.mjs',import.meta.url),Buffer.concat([b,Buffer.from('\nexport {normalizeCommand,normalizeEvent,transition,equal};\n')]));
