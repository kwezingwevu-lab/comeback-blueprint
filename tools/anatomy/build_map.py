"""Z-Anatomy atlas -> the app's 3D body map (src/mm/mm_data.js). Run with a Python that has bpy:
   <bpy python> -I build_map.py <Startup.blend> --out FILE.js [--tris 30000]
Left half only (the module mirrors it). Muscles come from groups.json; the neutral base is the atlas's own body surface, true at the
head, hands and feet and drawn in under the muscles everywhere else, so no gap shows. Faces no level camera can see are dropped.
Same input = same bytes. The result is adapted from the atlas: CC BY-SA 4.0, see LICENCE-NOTICE.md."""
import bpy, bmesh, sys, os, json, argparse, base64
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

A = argparse.ArgumentParser()
A.add_argument('blend'); A.add_argument('--out', required=True); A.add_argument('--tris', type=int, default=30000)
a = A.parse_args(); here = os.path.dirname(os.path.abspath(__file__))
G = json.load(open(os.path.join(here, 'groups.json'), encoding='utf8')); M = G['muscles']; MAP = G['map']
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a.blend), use_scripts=False)   # the atlas's own script never runs
scene = bpy.data.scenes.new('extract'); bpy.context.window.scene = scene
IDS = {g['key']: g['id'] for g in MAP['groups']}

def log(*x): print(*x, flush=True)
def app(v): return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)                    # z up, front -y  ->  y up, front +z; the body's left stays +x
def raw(o, mods=True):
    """World-space triangles in app axes."""
    c = o.copy(); mw = o.matrix_world.copy(); c.parent = None; c.constraints.clear(); c.matrix_world = mw; c.data = o.data.copy(); c.hide_viewport = False
    if not mods: c.modifiers.clear()
    scene.collection.objects.link(c); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = c.evaluated_get(dg); me = e.to_mesh()
    v = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3).astype('f8')
    me.calc_loop_triangles(); f = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('vertices', f); f = f.reshape(-1, 3)
    W = np.array(c.matrix_world); v = v @ W[:3, :3].T + W[:3, 3]
    if np.linalg.det(W[:3, :3]) < 0: f = f[:, ::-1]
    e.to_mesh_clear(); me = c.data; bpy.data.objects.remove(c); bpy.data.meshes.remove(me); return app(v), f
def clean(v, f):
    p = v[f]; ar = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) / 2
    f = f[(ar > 1e-12) & (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    u = np.unique(f); re = np.full(len(v), -1); re[u] = np.arange(len(u)); return v[u], re[f]
def weld(v, f, tol=1e-5):
    bm = tobm(v, f); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=tol); return frombm(bm)
def tobm(v, f):
    bm = bmesh.new(); vs = [bm.verts.new(x) for x in v.tolist()]
    for t in f.tolist():
        try: bm.faces.new([vs[i] for i in t])
        except ValueError: pass
    return bm
def frombm(bm):
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.index_update()
    v = np.array([x.co[:] for x in bm.verts]); f = np.array([[q.index for q in t.verts] for t in bm.faces]).reshape(-1, 3); bm.free(); return clean(v, f)
def outward(v, f): return f[:, ::-1] if np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum() < 0 else f
def decimate(v, f, n):
    if len(f) <= n: return v, f
    me = bpy.data.meshes.new('d'); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('d', me); scene.collection.objects.link(o)
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = n / len(f); d.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = o.evaluated_get(dg); m = e.to_mesh()
    v = np.array([x.co[:] for x in m.vertices]); m.calc_loop_triangles(); f = np.array([t.vertices[:] for t in m.loop_triangles]); e.to_mesh_clear()
    bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return clean(v, f)
def normals(v, f):
    p = v[f]; e = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); n = np.zeros_like(v)
    for k in range(3): np.add.at(n, f[:, k], e)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-20)
def cut(v, f, at, to, side=1):
    """The part of a left-half body on the outer side of the line at -> to, drawn through the body front to back."""
    d = np.array(to) - at; n = np.array([-d[1], d[0], 0]); n /= np.linalg.norm(n); n = n if n[0] > 0 else -n; p = np.array([at[0], at[1], 0])
    return half(v, f, p, n * side)
def half(v, f, p, n):
    bm = tobm(v, f); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=n, dist=1e-6)
    v, f = frombm(bm); return clean(v, f[(v[f].mean(1) - p) @ n > 0])
def tree(parts):
    V, F, k = [], [], 0
    for v, f in parts: V.append(v); F.append(f + k); k += len(v)
    V = np.concatenate(V); F = np.concatenate(F); return BVHTree.FromPolygons(V.tolist(), F.tolist())
def mirrored(parts): return parts + [(v * [-1, 1, 1], f[:, ::-1]) for v, f in parts]

# ---- muscles ----
P = []                                                                           # name, group key, weight, vertices, faces
for m in M + MAP['more']:
    o = bpy.data.objects.get(m['atlas'] + '.l')
    if o is None or o.type != 'MESH': raise SystemExit('missing: ' + m['atlas'])
    v, f = raw(o); v, f = weld(v, f); f = outward(v, f); c = m.get('split')
    if c:                                                                        # one or more lines: what lies inside all of them goes
        keepers = []
        for at, to in m.get('mapLines', [[c['at'], c['to']]]): x = cut(v, f, at, to); keepers.append(x); v, f = cut(v, f, at, to, -1)
        v = np.concatenate([x[0] for x in keepers]); f = np.concatenate([x[1] + sum(len(y[0]) for y in keepers[:j]) for j, x in enumerate(keepers)])                                     # the sheets over the erectors and over the abs are left out: the muscles under them show
    P.append([m['atlas'], m.get('mapMesh', m.get('mesh', 'body')), m.get('mapWeight', m.get('weight', 1)), v, f])
# ---- the body surface ----
S = []; true = []; k = 0
for o in sorted((o for o in bpy.data.objects if o.type == 'MESH' and o.name.endswith('.l') and o.users_collection and o.users_collection[0].name.startswith('9:')), key=lambda o: o.name):
    n = o.name[:-2]
    if n in MAP['skinLeaveOut'] or not len(o.data.polygons): continue
    v, f = raw(o, False); S.append((v, f + k)); k += len(v); true += [-1. if n in MAP['skinFlat'] else float(n in MAP['skinTrue'])] * len(v)
sv = np.concatenate([x[0] for x in S]); sf = np.concatenate([x[1] for x in S]); true = np.array(true, float)
bm = tobm(sv, sf); lay = bm.verts.layers.float.new('t'); bm.verts.ensure_lookup_table()
for q, t in zip(bm.verts, true): q[lay] = t
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=6e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
for q in bm.verts:
    if abs(q.co.x) < 2.5e-3: q.co.x = 0                                         # the surface closes on the midline
other = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:])['geom']; other = [x for x in other if isinstance(x, (bmesh.types.BMVert, bmesh.types.BMFace))]
for q in other:
    if isinstance(q, bmesh.types.BMVert): q.co.x = -q.co.x
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
r = bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=400)['faces']; log('holes closed in the body surface:', [len(x.verts) for x in r])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.triangulate(bm, faces=bm.faces[:])
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(-1, 0, 0), dist=1e-6, clear_outer=True)
bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.index_update()
true = np.array([q[lay] for q in bm.verts]); sv = np.array([q.co[:] for q in bm.verts]); sf = np.array([[q.index for q in t.verts] for t in bm.faces]); bm.free()
sv[np.abs(sv[:, 0]) < 1e-5, 0] = 0
def edges(f): return np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
def smooth(x, w, E):
    s = np.zeros(x.shape); c = np.zeros(len(x)); ww = w if x.ndim == 1 else w[:, None]
    for i, j in ((0, 1), (1, 0)): np.add.at(s, E[:, i], (x * ww)[E[:, j]]); np.add.at(c, E[:, i], w[E[:, j]])
    return s, c
def film(v, E, flat, n):                                                         # skinFlat: a plain soap-film surface between its borders
    one = np.ones(len(v)); m0 = v[:, 0] < 1e-6
    for _ in range(n): s_, c = smooth(v, one, E); z = s_ / np.maximum(c, 1)[:, None]; z[m0, 0] = 0; v[flat] = z[flat]
    return v
sv = film(sv, edges(sf), true < 0, 600)
# one Loop subdivision, so the face, fingers and toes are round
me = bpy.data.meshes.new('s'); me.from_pydata(sv.tolist(), [], sf.tolist()); me.attributes.new('t', 'FLOAT', 'POINT').data.foreach_set('value', true.astype('f4'))
o = bpy.data.objects.new('s', me); scene.collection.objects.link(o); d = o.modifiers.new('s', 'SUBSURF'); d.levels = 1
dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = o.evaluated_get(dg); m = e.to_mesh()
sv = np.array([x.co[:] for x in m.vertices]); m.calc_loop_triangles(); sf = np.array([t.vertices[:] for t in m.loop_triangles]); t = np.empty(len(sv), 'f4'); m.attributes['t'].data.foreach_get('value', t); true = t.astype(float); flat = true < -.01; true = np.maximum(true, 0)
e.to_mesh_clear(); bpy.data.objects.remove(o)
c = sv[sf].mean(1); nn = np.cross(sv[sf[:, 1]] - sv[sf[:, 0]], sv[sf[:, 2]] - sv[sf[:, 0]])
if (nn * (c - [np.median(sv[:, 0]), 0, 0]))[:, 2].sum() < 0: sf = sf[:, ::-1]
sn = normals(sv, sf)
bones = []
for n in MAP['bones']:
    v, f = raw(bpy.data.objects[n]); bones.append((v, outward(v, f)))
TM = tree(mirrored([(p[3], p[4]) for p in P])); TB = tree(mirrored(bones)); depth = np.full(len(sv), np.nan); need = np.zeros(len(sv))
for i in range(len(sv)):
    if true[i] > .99: depth[i] = 0; continue
    q = Vector(sv[i] + sn[i] * .012); d = Vector(-sn[i]); x = TM.ray_cast(q, d, .06)[3]; y = TB.ray_cast(q, d, .06)[3]
    x = x - .012 if x is not None else 9; y = y - .012 if y is not None else 9
    if min(x, y) < 9: depth[i] = max(x + .0035, 0) if x <= y else max(y - .0012, 0)
    if x < 9 and x <= y: need[i] = max(x + .002, 0)
E = edges(sf); far = np.where(true > .99, 0., 9.); L = np.linalg.norm(sv[E[:, 0]] - sv[E[:, 1]], axis=1)
for _ in range(60): np.minimum.at(far, E[:, 0], far[E[:, 1]] + L); np.minimum.at(far, E[:, 1], far[E[:, 0]] + L)
fade = np.clip(far / np.where(sv[:, 1] > 1.3, .02, .045), 0, 1); fade = fade * fade * (3 - 2 * fade)       # hands and feet run into the limb as skin over tendons
known = ~np.isnan(depth); w = known.astype(float); x = np.nan_to_num(depth)
for _ in range(60):
    if w.all(): break
    s, c = smooth(x, w, E); new = (w == 0) & (c > 0); x[new] = s[new] / c[new]; w[new] = 1
for _ in range(6):
    s, c = smooth(x, np.ones(len(x)), E); x = np.maximum(np.where(true > .99, 0, .4 * x + .6 * s / np.maximum(c, 1)), need)
x = x * fade; mid = sv[:, 0] < 1e-6; sn[mid, 0] = 0; sn /= np.maximum(np.linalg.norm(sn, axis=1, keepdims=True), 1e-9)
sv = sv - sn * x[:, None]; sv[:, 0] = np.where(mid, 0, np.maximum(sv[:, 0], 0)); sv = film(sv, E, flat, 900); sv, sf = clean(sv, sf)
P.append(['body surface', 'body', MAP['skinWeight'], sv, sf]); SK = len(P) - 1

# ---- midline: nothing crosses it, and what touches it is on it ----
for p in P:
    if p[3][:, 0].min() < -1e-6:
        v = p[3].copy(); v[:, 0] = np.maximum(v[:, 0], 0); p[3], p[4] = clean(v, p[4])

DIRS = [Vector((np.sin(t) * np.cos(e), np.sin(e), np.cos(t) * np.cos(e))) for e in np.radians((6, -8, 20)) for t in np.radians(np.arange(0, 360, 10))]
def seen(v, f, T):
    """Faces a level camera somewhere round the figure can see, and one ring more."""
    p = v[f]; n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-20); out = np.zeros(len(f), bool)
    ww = np.array([[1 / 3, 1 / 3, 1 / 3], [.8, .1, .1], [.1, .8, .1], [.1, .1, .8]])
    for i in range(len(f)):
        N = Vector(n[i])
        ds = [d for d in DIRS if d.dot(N) > .02]
        for u in ww:
            q = Vector(u @ p[i]) + N * 2e-4
            if any(T.ray_cast(q, d, 3)[0] is None for d in ds): out[i] = True; break
    vs = np.zeros(len(v), bool); vs[f[out]] = True; return out | vs[f].any(1)
def area(v, f): p = v[f]; return np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1).sum() / 2

# ---- first pass at a coarse budget finds what shows; the second spends the triangles there ----
coarse = [decimate(p[3], p[4], max(120, min(len(p[4]), int(5e4 * area(p[3], p[4]) + 150)))) for p in P]; T = tree(mirrored(coarse)); log('coarse', sum(len(f) for v, f in coarse))
vis = [seen(v, f, T) for v, f in coarse]; VA = np.array([area(v, f[s]) if s.any() else 0 for (v, f), s in zip(coarse, vis)]); FA = np.array([area(v, f) for v, f in coarse])
keep = [i for i in range(len(P)) if VA[i] > 2e-5]; src = {i: tree([(P[i][3], P[i][4])]) for i in keep}
for i in range(len(P)):
    if i not in keep: log('hidden, left out:', P[i][0])
need = np.array([VA[i] ** .75 * P[i][2] for i in keep]); frac = np.array([VA[i] / FA[i] for i in keep]); K = a.tris / need.sum()
for turn in range(3):
    fin = []
    for i, x, r in zip(keep, need, frac): fin.append(decimate(P[i][3], P[i][4], max(60, int(K * x / max(r, .08)))))
    T = tree(mirrored(fin)); s = [seen(v, f, T) for v, f in fin]; n = sum(int(x.sum()) for x in s); log('pass', turn, n)
    if abs(n - a.tris) < a.tris * .02: break
    K *= a.tris / n
# ---- normals from the full mesh, occlusion, groups ----
rng = np.random.RandomState(7); H = []
for j in range(72): r = np.sqrt((j + .5) / 72); t = j * 2.399963; H.append((r * np.cos(t), r * np.sin(t), np.sqrt(1 - r * r)))
OV, ON, OG, OA, OF = [], [], [], [], []; base = 0; count = {}
for i, (v, f), sm in zip(keep, fin, s):
    own = normals(v, f); v, f0 = v, f[sm]; u = np.unique(f0); re = np.full(len(v), -1); re[u] = np.arange(len(u)); v = v[u]; own = own[u]; f0 = re[f0]
    full_n = normals(P[i][3], P[i][4]); ff = P[i][4]; fv = P[i][3]; nr = own.copy()
    for k in range(len(v)):
        co, _, fi, _ = src[i].find_nearest(Vector(v[k]))
        tri = ff[fi]; q = fv[tri]; w = 1 / (np.linalg.norm(q - np.array(co), axis=1) + 1e-6); g = (full_n[tri] * w[:, None]).sum(0); g /= max(np.linalg.norm(g), 1e-9)
        if not own[k].any(): nr[k] = g if g.any() else [0, 0, 1]
        elif g @ own[k] > .5: nr[k] = (g * .75 + own[k] * .25); nr[k] /= np.linalg.norm(nr[k])
    gk = np.full(len(f0), IDS[P[i][1]])
    if i == SK:
        c = v[f0].mean(1)
        for z in MAP['skinGroups']: gk[(c[:, 0] < z['x']) & (c[:, 1] > z['y'][0]) & (c[:, 1] < z['y'][1]) & (c[:, 2] * z['front'] > 0)] = IDS[z['mesh']]
    for g in np.unique(gk):
        t = f0[gk == g]; u = np.unique(t); re = np.full(len(v), -1); re[u] = np.arange(len(u)); ao = []
        for k in u:
            N = nr[k]; X = np.cross(N, [0, 1, 0] if abs(N[1]) < .9 else [1, 0, 0]); X /= np.linalg.norm(X); Y = np.cross(N, X); q = Vector(v[k] + N * 8e-4); o_ = 0
            for h in H:
                d = T.ray_cast(q, Vector(X * h[0] + Y * h[1] + N * h[2]), .16)[3]; o_ += 1 if d is None else (d / .16) ** 1.5 * .8
            ao.append(o_ / len(H))
        OV.append(v[u]); ON.append(nr[u]); OG.append(np.full(len(u), g)); OA.append(ao); OF.append(re[t] + base); base += len(u); count[int(g)] = count.get(int(g), 0) + len(t)
V = np.concatenate(OV); N = np.concatenate(ON); Gd = np.concatenate(OG).astype('u1'); AO = np.concatenate(OA); F = np.concatenate(OF)
AO = np.rint(255 * np.clip((AO - .06) / .8, 0, 1) ** .85).astype('u1')
for q, x in MAP['aoFloor'].items(): z = Gd == IDS[q]; AO[z] = np.maximum(AO[z], x)       # no dark strip down the belly, no black slit along the spine
y0, y1 = V[:, 1].min(), V[:, 1].max(); k = 2 / (y1 - y0); V = (V - [0, (y0 + y1) / 2, 0]) * k
lo = V.min(0); lo[0] = 0; V[:, 0] = np.where(V[:, 0] < 4e-4 * k, 0, V[:, 0]); sc = (V.max(0) - lo) / 65535
Q = np.clip(np.rint((V - lo) / sc), 0, 65535).astype('<u2'); assert len(Q) < 65536
b = lambda x: base64.b64encode(x.tobytes()).decode()
D = dict(v=1, mirror=True, groups=MAP['groups'], n=len(Q), t=len(F), q=dict(pmin=[float('%.7g' % x) for x in lo], pscale=[float('%.9g' % x) for x in sc]),
         pos=b(Q), nrm=b(np.rint(N * 127).astype('i1')), gid=b(Gd), ao=b(AO), idx=b(F.astype('<u2')), idx32=False, credit=MAP['credit'])
t = 'window.MM_DATA = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n'; open(a.out, 'w', encoding='utf8').write(t)
log('MAP', len(Q), 'vertices', len(F), 'half triangles', len(t.encode()), 'bytes', 'height %.4f m' % (y1 - y0), 'ao', np.percentile(AO, [5, 25, 50, 75, 95]).tolist()); log({g['key']: count.get(g['id'], 0) for g in MAP['groups']})
