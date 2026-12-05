export const shots=[
  {
    "id": "space",
    "start": 0,
    "end": 2.2,
    "eye": [
      [
        0,
        6,
        48
      ],
      [
        3,
        5,
        36
      ]
    ],
    "target": [
      [
        0,
        0,
        0
      ],
      [
        0,
        0,
        0
      ]
    ]
  },
  {
    "id": "fleet",
    "start": 2.2,
    "end": 5,
    "eye": [
      [
        32,
        18,
        64
      ],
      [
        12,
        12,
        42
      ]
    ],
    "target": [
      [
        0,
        0,
        0
      ],
      [
        0,
        0,
        0
      ]
    ]
  },
  {
    "id": "frontier",
    "start": 5,
    "end": 7.7,
    "eye": [
      [
        20,
        12,
        48
      ],
      [
        8,
        5,
        30
      ]
    ],
    "target": [
      [
        0,
        0,
        0
      ],
      [
        0,
        0,
        0
      ]
    ]
  },
  {
    "id": "landing",
    "start": 7.7,
    "end": 10.3,
    "eye": [
      [
        36,
        28,
        58
      ],
      [
        24,
        12,
        38
      ]
    ],
    "target": [
      [
        16,
        2,
        14
      ],
      [
        16,
        3,
        14
      ]
    ]
  },
  {
    "id": "logo",
    "start": 10.3,
    "end": 12,
    "eye": [
      [
        24,
        12,
        38
      ],
      [
        24,
        12,
        38
      ]
    ],
    "target": [
      [
        16,
        3,
        14
      ],
      [
        16,
        3,
        14
      ]
    ]
  }
];
export function sample(t){if(!Number.isFinite(t))throw Error("invalid time");t=Math.max(0,Math.min(12,t));const s=shots.find(x=>t<x.end)||shots[4],u=(t-s.start)/(s.end-s.start),e=u*u*(3-2*u),mix=(a,b)=>a.map((v,i)=>v+(b[i]-v)*e);return {id:s.id,t,u,eye:mix(...s.eye),target:mix(...s.target),fade:s.id==="logo"?Math.min(1,u*4):Math.max(0,1-Math.min(u,1-u)*15),done:t===12};}
export function launchDecision({firstLaunch,ready,reduced,hidden,hostSafe}){return hostSafe&&firstLaunch&&ready&&!reduced&&!hidden?"play":"continue";}
export function transition(state,event){if(state.phase==="done")return state;if(event==="ended")return {...state,phase:"done",reason:event,completed:true};if(["skip","error","background","reduced","deadline","host-stop"].includes(event))return {...state,phase:"done",reason:event,completed:false};return state;}
