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
            verts.append((d*cos(a) ,d*sin(a),x*.001) if vertical else (x*.001,d*cos(a),d*sin(a)))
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

lathe('Damped foot',[(-55,0),(-55,78),(-54,84),(-51,85),(-50,85),(-49,81),(-49,0)],112,'black',0,True)
lathe('Diamond grip',[(-49,0),(-49,83),(-48,86),(-42,86),(-41,84),(-41,0)],256,'steel',.94,True)
lathe('Gilded rim',[(-45,85),(-44,87.6),(-43,87.6),(-42,85)],128,'brass',0,True)
lathe('Degree scale',[(-41,0),(-41,84),(-40,85),(-38,84),(-37,76),(-37,0)],128,'steel',0,True)
lathe('Rubber cushion',[(-37,0),(-37,73),(-36,73),(-36,0)],128,'black',0,True)
lathe('Retaining ring',[(-37,73),(-36,74),(-36,75),(-37,76)],128,'brass',0,True)
(root/'src'/'goniometer.json').write_text(json.dumps(parts,separators=(',',':')))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets'/'generated'/'goniometer.blend'))
