"""Build a laboratory collimator barrel about the optical X axis in metres."""
import bpy, os, math, json
from math import cos,sin,pi
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
parts=[]
def lathe(name,profile,k,material,ribs=0,vertical=False):
    verts=[]
    for x,r in profile:
        for j in range(k):
            a=2*pi*j/k
            d=(r+ribs*(j%2))*.001
            verts.append((d*cos(a)-.032,d*sin(a),x*.001) if vertical else (x*.001,d*cos(a),d*sin(a)))
    faces=[]
    for i in range(len(profile)-1):
        for j in range(k):
            u=i*k+j
            v=i*k+(j+1)%k
            faces.extend([(u,v,u+k),(u+k,v,v+k)])
    m=bpy.data.meshes.new(name)
    m.from_pydata(verts,[],faces)
    m.update()
    ob=bpy.data.objects.new(name,m)
    bpy.context.scene.collection.objects.link(ob)
    mat=bpy.data.materials.new(name)
    mat.diffuse_color={'steel':(.38,.42,.45,1),'black':(.045,.042,.049,1),'brass':(.66,.34,.12,1),'lens':(.84,.96,1,1)}[material]
    mat.metallic=.82
    mat.roughness=.23
    ob.data.materials.append(mat)
    for p in m.polygons:p.use_smooth=True
    parts.append(dict(material=material,xyz=[round(c,7) for v in verts for c in v],idx=[i for f in faces for i in f]))
lathe('Collimator', [(-69,0),(-69,14),(-68,16),(-65,16),(-65,17),(-58,17),(-58,16),(-15,16),(-14,15),(-12,15),(-12,12),(-3,12),(-2,11),(-2,0)],64,'black')
lathe('Knurled focus',[(-61,16),(-60,17),(-58,17),(-57,17.6),(-44,17.6),(-43,17),(-42,16)],112,'black',.65)
for x in [-65,-43,-15,-6]:
    r=17 if x<-17 else (16 if x<-10 else 12)
    lathe('Machined collar',[(x-1,r-2),(x-1,r),(x-.5,r+.35),(x+.5,r+.35),(x+1,r),(x+1,r-2)],48,'steel' if x!=-15 else 'brass')
lathe('Aperture stop',[(-4,11),(-3,13),(-1,13),(0,12),(0,5),(-1,4)],64,'black')
lathe('Exit window',[(-.7,5),(0,3),(.15,0)],48,'lens')
lathe('Stand',[(-54,0),(-54,24),(-53,25),(-50,25),(-49,23),(-48,8),(-46,6),(-44,5),(-19,5),(-18,8),(-13,8)],64,'steel',0,True)
lathe('Base bevel',[(-53,24),(-53,25.4),(-51,25.4),(-51,24)],64,'black',0,True)
(root/'src'/'barrel.json').write_text(json.dumps(parts,separators=(',',':')))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets'/'generated'/'Collimator.blend'))
