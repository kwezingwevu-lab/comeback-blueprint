"""Z-Anatomy atlas -> a compact muscle pack. Run with a Python that has bpy:
   <bpy python> -I extract.py <Startup.blend> --out DIR [--tris 40000] [--mirror] [--name muscles_40k]
Writes NAME.bin (positions uint16 x3, then indices uint16), NAME.json (header) and NAME.manifest.txt. Same input = same bytes.
--mirror packs the left side only (the atlas's right side is its mirror image); the reader reflects x."""
import bpy, bmesh, sys, os, json, argparse, hashlib
import numpy as np

A = argparse.ArgumentParser()
A.add_argument('blend'); A.add_argument('--out', required=True); A.add_argument('--tris', type=int, default=40000)
A.add_argument('--mirror', action='store_true'); A.add_argument('--name')
A.add_argument('--groups', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'groups.json'))
a = A.parse_args()
name = a.name or 'muscles_%dk%s' % (round(a.tris / 1000), '_half' if a.mirror else '')
MAP = json.load(open(a.groups, encoding='utf8'))['muscles']
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a.blend), use_scripts=False)   # the atlas's own script never runs

def bodies(side):
    """Muscle bodies are MESH objects called NAME.l / NAME.r. NAME.ol/.el (and o1l, e2l ...) are the origin and insertion patches on
    the bones, .j/.i the label lines, .t/.s text, .g empty group parents: none of those can match an exact NAME.side."""
    for m in MAP:
        o = bpy.data.objects.get(m['atlas'] + '.' + side)
        if o is None or o.type != 'MESH' or len(o.data.polygons) < 50: raise SystemExit('missing muscle body: %s.%s' % (m['atlas'], side))
        yield m, o

scene = bpy.data.scenes.new('extract'); bpy.context.window.scene = scene        # a clean scene: hidden collections cannot drop an object

def mesh_of(o, tris=None):
    """World-space triangles after the object's modifiers, welded, loose parts dropped; decimated to `tris`."""
    c = o.copy(); mw = o.matrix_world.copy(); c.parent = None; c.constraints.clear(); c.matrix_world = mw
    c.data = o.data.copy(); c.hide_viewport = False; c.shape_key_clear() if c.data.shape_keys else None
    scene.collection.objects.link(c)
    w = c.modifiers.new('weld', 'WELD'); w.merge_threshold = 1e-5
    c.modifiers.new('tri', 'TRIANGULATE')
    def ev():
        dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = c.evaluated_get(dg); me = e.to_mesh()
        v = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
        me.calc_loop_triangles(); f = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('vertices', f); f = f.reshape(-1, 3)
        M = np.array(c.matrix_world); v = v @ M[:3, :3].T + M[:3, 3]
        if np.linalg.det(M[:3, :3]) < 0: f = f[:, ::-1]
        e.to_mesh_clear(); return v, f
    v, f = ev()
    if tris and len(f) > tris:
        d = c.modifiers.new('dec', 'DECIMATE'); d.ratio = tris / len(f); d.use_collapse_triangulate = True; v, f = ev()
    me = c.data; bpy.data.objects.remove(c); bpy.data.meshes.remove(me)
    p = v[f]; ar = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) / 2
    f = f[(ar > 1e-12) & (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    vol = np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum() / 6
    if vol < 0: f = f[:, ::-1]                                                   # every body faces outwards
    return v, f, ar.sum()

sides = ['l'] if a.mirror else ['l', 'r']
obs = [(s, m, o) for s in sides for m, o in bodies(s)]
src = [mesh_of(o) for s, m, o in obs]
area = np.array([x[2] for x in src]); full = np.array([len(x[1]) for x in src])
# budget: by area to the power .75 (small muscles keep their shape) times the weight, never under 60 nor above the source
total = a.tris / (2 if a.mirror else 1); w = area ** .75 * np.array([m['weight'] for s, m, o in obs]); k = total / w.sum()
for _ in range(40): t = np.clip(w * k, 60, full); k *= total / t.sum()
want = np.maximum(60, np.minimum(np.floor(t), full)).astype(int)

def appspace(v): return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)                # z up, front -y  ->  y up, front +z; the body's left stays +x
def cut(v, f, at, to):
    """Cuts a half (left or right, app axes) along the line at -> to, drawn through the body front to back; returns the faces inside and outside it."""
    s = 1 if v[:, 0].mean() > 0 else -1; d = np.array(to) - at; n = np.array([-d[1] * s, d[0], 0]); n /= np.linalg.norm(n); p = np.array([at[0] * s, at[1], 0])
    if n[0] * s < 0: n = -n                                                      # n points away from the midline
    bm = bmesh.new(); vs = [bm.verts.new(x) for x in v.tolist()]
    for t in f.tolist():
        try: bm.faces.new([vs[i] for i in t])
        except ValueError: pass
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=n, dist=1e-4)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.index_update()
    v = np.array([x.co[:] for x in bm.verts]); f = np.array([[q.index for q in t.verts] for t in bm.faces]); bm.free()
    k = (v[f].mean(1) - p) @ n < 0; return v, f[k], f[~k]
out = []
def emit(s, m, nm, v, f, part=None):
    f = f[np.lexsort((f[:, 2], f[:, 1], f[:, 0], f.max(1), f.min(1)))]
    order, first = np.unique(f.ravel(), return_index=True); order = order[np.argsort(first)]   # vertices in order of first use: compresses better
    re = np.full(len(v), -1); re[order] = np.arange(len(order)); out.append((s, m, nm, v[order], re[f], part))
for (s, m, o), n in zip(obs, want):
    v, f, _ = mesh_of(o, int(n)); v = appspace(v); c = m.get('split')
    if c:
        v, i, f = cut(v, f, c['at'], c['to']); emit(s, c, o.name, v, i, c['part'])
    emit(s, m, o.name, v, f)
allv = np.concatenate([x[3] for x in out]); lo = allv.min(0); sc = (allv.max(0) - lo) / 65535
P, I, items, nv, ni = [], [], [], 0, 0
for s, m, nm, v, f, part in out:
    q = np.clip(np.rint((v - lo) / sc), 0, 65535).astype('<u2'); assert len(q) < 65536
    items.append(dict(atlas=nm, side={'l': 'left', 'r': 'right'}[s], group=m['group'], regions=m['regions'], mesh=m['mesh'], v0=nv, nv=len(q), i0=ni, ni=int(f.size), **({'part': part} if part else {})))
    P.append(q); I.append(f.astype('<u2').ravel()); nv += len(q); ni += f.size
body = np.concatenate(P).tobytes() + np.concatenate(I).tobytes()
bone = [np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices]) for o in bpy.data.objects if o.type == 'MESH' and o.name in ('Parietal bone.l', 'Calcaneus.l', 'Frontal bone', 'Occipital bone')]
z0, z1 = min(b[:, 2].min() for b in bone), max(b[:, 2].max() for b in bone)
head = dict(v=1, name=name, units='metres', axes='x = body left, y = up, z = front', mirror=a.mirror, atlas=dict(units='metres', up='z', front='-y', heel=round(float(z0), 4), crown=round(float(z1), 4)),
            vertices=nv, triangles=ni // 3, pmin=[float('%.7g' % x) for x in lo], pscale=[float('%.7g' % x) for x in sc],
            layout='uint16 LE: vertices*3 positions, then indices, each muscle\'s indices starting at 0 for its own v0', posBytes=nv * 6, bytes=len(body),
            sha256=hashlib.sha256(body).hexdigest(), licence='CC BY-SA 4.0, see LICENCE-NOTICE.md', muscles=items)
os.makedirs(a.out, exist_ok=True); b = os.path.join(a.out, name)
open(b + '.bin', 'wb').write(body)
open(b + '.json', 'w', encoding='utf8').write(json.dumps(head, ensure_ascii=False, separators=(',', ':')) + '\n')
with open(b + '.manifest.txt', 'w', encoding='utf8') as h:
    h.write('%s: %d vertices, %d triangles, %d bytes, sha256 %s\natlas: metres, z up, heel %.4f, crown of the skull %.4f, so %.3f m tall\n\n' % (name, nv, ni // 3, len(body), head['sha256'], z0, z1, z1 - z0))
    src_n = {o.name: n for (s, m, o), n in zip(obs, full)}
    for it in items: h.write('%-62s %-20s %-11s %6d from %6d triangles in the atlas\n' % (it['atlas'] + (' / ' + it['part'] if 'part' in it else ''), it['group'] or '-', it['mesh'], it['ni'] // 3, src_n[it['atlas']]))
print('PACK', name, nv, 'vertices', ni // 3, 'triangles', len(body), 'bytes', head['sha256'][:12], 'height %.4f' % (z1 - z0))
