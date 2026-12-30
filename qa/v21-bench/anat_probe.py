import bpy,sys,collections
p=[a for a in sys.argv if a.endswith('.blend')][0]
bpy.ops.wm.open_mainfile(filepath=p)
print('blender',bpy.app.version_string,'objects',len(bpy.data.objects),'meshes',len(bpy.data.meshes),'collections',len(bpy.data.collections))
def walk(c,d=0):
    if d<3: print('  '*d+c.name, 'objs',len(c.objects),'kids',len(c.children))
    for k in c.children: walk(k,d+1)
walk(bpy.context.scene.collection)
types=collections.Counter(o.type for o in bpy.data.objects); print(types)
import re
names=[o.name for o in bpy.data.objects if o.type=='MESH']
for kw in ['rapezius','luteus maximus','iceps femoris','astrocnemius','ectus femoris','rector spinae','liocostalis','ongissimus','atissimus','eltoid','oleus','astus lateralis','emitendinosus','ectoralis major']:
    hit=[n for n in names if kw in n]; print(kw,len(hit),hit[:6])
tot=sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'); print('total polys',tot)
