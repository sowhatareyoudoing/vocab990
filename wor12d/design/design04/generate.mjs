import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {solid,seamAudit,ground,checkSurface} from './solid.mjs';
const root=path.dirname(fileURLToPath(import.meta.url)),read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const spec=read('hero.json'),old=read('../design03/modules.json'),boxes=spec.boxes.map(x=>x.box),oldBoxes=old.models.find(x=>x.id==='command').boxes,gb=ground();
const hero=solid(boxes,.25,[4,0,4]),legacy=solid(oldBoxes,.25,[4,0,4]),terrain=solid(gb,.5,[8,0,8]);
const report={seams:seamAudit(oldBoxes),hero:{triangles:hero.triangles,cells:hero.cells,faces:hero.unitFaces,checks:checkSurface(hero,boxes,[4,0,4])},oldUnion:{triangles:legacy.triangles,checks:checkSurface(legacy,oldBoxes,[4,0,4])},terrain:{triangles:terrain.triangles,checks:checkSurface(terrain,gb,[8,0,8])}};
for(const b of boxes){if(b.slice(0,3).some(x=>x<0)||b[0]+b[3]>8||b[2]+b[5]>8||b[1]+b[4]>9.25)throw Error('hero bounds');if(!(b[6] in spec.materials))throw Error('unknown material')}
for(let x=0;x<16;x+=.5)for(let z=0;z<16;z+=.5){const b=gb.find(b=>b[0]===x&&b[2]===z);if(!b||b[1]+b[4]!==0)throw Error('build plane');}
fs.mkdirSync(path.join(root,'out'),{recursive:true});fs.writeFileSync(path.join(root,'out/geometry.json'),JSON.stringify({hero,legacy,terrain,oldBoxes,oldMaterials:old.materials,oldPalette:old.palette}));
fs.writeFileSync(path.join(root,'out/source-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
