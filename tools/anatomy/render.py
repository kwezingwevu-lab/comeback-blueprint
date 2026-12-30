"""Proof picture of a pack: <bpy python> -I render.py PACK.json OUT.png [side,back,front] . Draws the pack itself, not the atlas, in Cycles on the processor."""
import bpy, sys, json, math
import numpy as np
head = json.load(open(sys.argv[1], encoding='utf8')); raw = open(sys.argv[1][:-5] + '.bin', 'rb').read(); views = (sys.argv[3] if len(sys.argv) > 3 else 'front,side,back').split(',')
COL = dict(upperback=(.95, .55, .08), midback=(.98, .78, .2), lats=(.2, .62, .75), lowerback=(.85, .16, .2), delts=(.35, .45, .85), chest=(.75, .4, .6), biceps=(.5, .7, .35), triceps=(.3, .55, .3),
           forearms=(.5, .5, .55), abs=(.6, .55, .45), obliques=(.5, .45, .38), glutes=(.9, .3, .5), quads=(.2, .7, .4), hamstrings=(.55, .3, .85), calves=(.15, .5, .95), body=(.35, .36, .4))
P = np.frombuffer(raw, '<u2', head['vertices'] * 3).reshape(-1, 3) * np.array(head['pscale']) + np.array(head['pmin']); I = np.frombuffer(raw, '<u2', offset=head['posBytes'])
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; mats = {}
for k, c in COL.items():
    m = mats[k] = bpy.data.materials.new(k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .55
turn = dict(front=0, side=-90, back=180); W = .75
for vi, vw in enumerate(views):
    r = math.radians(turn[vw]); cx = (vi - (len(views) - 1) / 2) * W
    for it in head['muscles']:
        v = P[it['v0']:it['v0'] + it['nv']]; f = I[it['i0']:it['i0'] + it['ni']].reshape(-1, 3).astype(int)
        for s in ([1, -1] if head['mirror'] else [1]):
            q = v * [s, 1, 1]; g = f[:, ::s]; x = q[:, 0] * math.cos(r) + q[:, 2] * math.sin(r) + cx; z = -q[:, 0] * math.sin(r) + q[:, 2] * math.cos(r)
            me = bpy.data.meshes.new('m'); me.from_pydata(np.stack([x, -z, q[:, 1]], 1).tolist(), [], g.tolist()); me.shade_smooth(); me.materials.append(mats[it['mesh']]); S.collection.objects.link(bpy.data.objects.new('m', me))
def add(o, loc, rot): S.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(d) for d in rot]; return o
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(W * len(views), 1.75); S.camera = add(bpy.data.objects.new('c', cam), (0, -5, .84), (90, 0, 0))
for e, rot, an in ((3.2, (50, 0, -40), 8), (1.2, (60, 0, 50), 20)): l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.angle = math.radians(an); add(bpy.data.objects.new('l', l), (0, 0, 3), rot)
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.05, .06, .08, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = 2.5
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 24; S.cycles.max_bounces = 2; S.cycles.use_denoising = False; S.view_settings.view_transform = 'Standard'
S.render.threads_mode = 'FIXED'; S.render.threads = 2
S.render.resolution_x = int(1300 * W * len(views) / 1.75 * .9); S.render.resolution_y = int(1300 * .9); S.render.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True)
