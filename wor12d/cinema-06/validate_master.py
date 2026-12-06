import json,math
from pathlib import Path
def load():
    p=Path(__file__).with_name('master.json')
    s=json.loads(p.read_text())
    assert s['units_m']==100
    rings=s['rings']
    assert [r['id'] for r in rings]==['R0','R1','R2','R3']
    for a,b in zip(rings,rings[1:]):
        assert a['radius']+a['width']/2 < b['radius']-b['width']/2
    assert len(set(s['spokes_deg']))==8 and s['spokes_deg']==list(range(0,360,45))
    seen={'HUB'}
    for _ in s['connections']:
        for a,b in s['connections']:
            if a in seen or b in seen:seen.update((a,b))
    assert seen=={'HUB','R0','R1','R2','R3','S1','S2','D-S'}
    z=s['zone'];assert z['origin']==[0,-rings[-1]['radius'],0]
    assert z['bay_clear_width']*s['units_m']>s['ships']['capital_m']
    assert z['bay_clear_depth']*s['units_m']>s['ships']['capital_m']
    assert z['bay_clear_height']>0
    for a,b in zip(z['dock_bay_centers_x'],z['dock_bay_centers_x'][1:]):
        assert b-a>z['bay_clear_width']
    assert z['spoke_south']['y'][1]==rings[-1]['radius']-rings[-2]['radius']
    print('PASS master topology, ring clearances, nominal bay/ship fit and graph (not engineering validation)')
    return s
if __name__=='__main__':load()
