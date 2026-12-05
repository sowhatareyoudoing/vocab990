// Independent allowlist extracted from approved DESIGN-02 commit 719b82887f1c2a581faa058a009ed9262373d149.
export const pins=[
  {
    "id": "command",
    "bytes": 61828,
    "sha256": "d794d953e173affaa2367fa5a06cd02cd30003d19c48388519b785a654302029",
    "footprint": [
      2,
      2
    ]
  },
  {
    "id": "power",
    "bytes": 13416,
    "sha256": "69993a8e5e10322bbbf891ec08f56109534596d9eab6aeae22e8163281828adb",
    "footprint": [
      2,
      2
    ]
  },
  {
    "id": "research",
    "bytes": 10912,
    "sha256": "63b30621303125374e1893bf3e1e62901bc1c1b64857e75c8d4a7f77d8ccfba8",
    "footprint": [
      2,
      1
    ]
  },
  {
    "id": "data",
    "bytes": 11668,
    "sha256": "163802e45f33745e5aee55424a5708748693df89f12af62ba2757dce77d73ebe",
    "footprint": [
      1,
      2
    ]
  },
  {
    "id": "bio",
    "bytes": 12760,
    "sha256": "4d715f3b17dc44220700ded5e95e02bd514991ae29d1f2fb731596e824418642",
    "footprint": [
      2,
      2
    ]
  },
  {
    "id": "hangar",
    "bytes": 15184,
    "sha256": "01d23e8d0baf9c1ebedd476fe8d19780a02fee6e990d485baa18b92d21f17bcd",
    "footprint": [
      3,
      2
    ]
  }
];
export const placements=[["command",3,1],["power",0,1],["research",3,4],["data",6,1],["bio",0,4],["hangar",5,4]];
export function validateManifest(manifest,spec){const a=manifest.assets.filter(x=>x.role==='development-candidate');if(a.length!==pins.length||new Set(a.map(x=>x.id)).size!==pins.length)throw Error('asset set mismatch');for(const p of pins){const x=a.find(x=>x.id===p.id);if(!x||x.bytes!==p.bytes||x.sha256!==p.sha256||JSON.stringify(x.footprint)!==JSON.stringify(p.footprint))throw Error('asset pin mismatch '+p.id);}if(JSON.stringify(spec.placements)!==JSON.stringify(placements))throw Error('layout pin mismatch');}
