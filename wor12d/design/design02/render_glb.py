"""Optional independent GLB preview with VTK 9.x; not a Blender/Three.js render."""
from pathlib import Path
import json
import vtk
ROOT=Path(__file__).resolve().parent
SPEC=json.loads((ROOT/'modules.json').read_text(encoding='utf8'))
def render(name,placements,center,scale,board=None):
    w=vtk.vtkRenderWindow();w.SetOffScreenRendering(1);w.SetSize(1200,900);w.SetMultiSamples(4)
    r=vtk.vtkRenderer();w.AddRenderer(r);importers=[]
    for id,x,z in placements:
        previous={a.GetAddressAsString('') for a in r.GetActors()};imp=vtk.vtkGLTFImporter();imp.SetFileName(str(ROOT/'glb'/f'{id}.glb'));imp.SetRenderWindow(w)
        if not imp.Update():raise RuntimeError(id+' import failed')
        added=[a for a in r.GetActors() if a.GetAddressAsString('') not in previous]
        if not added:raise RuntimeError(id+' no actors')
        for a in added:a.AddPosition(x,0,z)
        importers.append(imp)
    def cube(x,z,dx,dz,color):
        s=vtk.vtkCubeSource();s.SetCenter(x,-.2,z);s.SetXLength(dx);s.SetYLength(.4);s.SetZLength(dz);m=vtk.vtkPolyDataMapper();m.SetInputConnection(s.GetOutputPort());a=vtk.vtkActor();a.SetMapper(m);a.GetProperty().SetColor(*color);r.AddActor(a)
    if board:
        for x in range(board[0]):
            for z in range(board[1]):cube(x*4+2,z*4+2,3.96,3.96,(.18,.24,.31) if (x+z)%2 else (.12,.18,.26))
    else:cube(0,0,9,9,(.18,.24,.31))
    r.SetBackground(.025,.045,.075);r.SetBackground2(.11,.17,.25);r.GradientBackgroundOn();r.RemoveAllLights()
    for pos,i,col in [((20,30,10),1.0,(.85,.92,1)),((-20,15,5),.55,(.7,.8,1)),((10,10,-20),.45,(1,.8,.6))]:
        l=vtk.vtkLight();l.SetLightTypeToSceneLight();l.SetPosition(*pos);l.SetFocalPoint(*center);l.SetIntensity(i);l.SetColor(*col);r.AddLight(l)
    c=r.GetActiveCamera();c.SetFocalPoint(*center);c.SetPosition(center[0]+36,center[1]+29,center[2]+36);c.SetViewUp(0,1,0);c.ParallelProjectionOn();c.SetParallelScale(scale);r.ResetCameraClippingRange();w.Render();f=vtk.vtkWindowToImageFilter();f.SetInput(w);f.Update();wr=vtk.vtkPNGWriter();wr.SetFileName(str(ROOT/name));wr.SetInputConnection(f.GetOutputPort());wr.Write();w.Finalize()
if __name__=='__main__':
    render('command_before.png',[('command-baseline',0,0)],(0,4.2,0),7.5)
    render('command_after.png',[('command',0,0)],(0,4.2,0),7.5)
    sizes={m['id']:m['size'] for m in SPEC['models']};placements=[(i,x*4+sizes[i][0]*2,z*4+sizes[i][1]*2) for i,x,z in SPEC['placements']]
    render('outpost.png',placements,(16,2,14),21,SPEC['board'])
