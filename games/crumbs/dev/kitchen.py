# CRUMBS look test: builds the kitchen corner, bakes the light and writes everything the page needs.
#   blender -b --factory-startup -P kitchen.py -- <out folder> <steps: scene,view,light,env,export,height> [samples]
# 1 Blender unit = 1 cm. Game (x, y up, z to the room) = Blender (x, -z, y). Assets (all CC0, Poly Haven) lie in ../../../../_crumbs-assets
import bpy, sys, os, math, random, json, base64
from mathutils import Vector, Matrix, noise
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0].replace('\\', '/') + '/'; STEPS = A[1].split(','); SPP = int(A[2]) if len(A) > 2 else 256
HERE = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/'); AS = os.path.abspath(HERE + '/../../../../_crumbs-assets').replace('\\', '/') + '/'; os.makedirs(OUT, exist_ok=True); random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
for d in pr.devices: d.use = d.type == 'OPTIX'
S.cycles.device = 'GPU'; S.cycles.max_bounces = 8; S.cycles.diffuse_bounces = 5; S.cycles.sample_clamp_indirect = 20; S.cycles.use_denoising = True
G = lambda x, y, z: Vector((x, -z, y))

# ------------------------------------------------ materials
def img(path, data=False):
    i = bpy.data.images.load(path, check_existing=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i
def mat(name, color=(.8, .8, .8), rough=.5, metal=0, maps=None, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): p.inputs[k.replace('_', ' ')].default_value = v
    if maps:
        def tex(f, data): n = nt.nodes.new('ShaderNodeTexImage'); n.image = img(maps + f, data); return n
        nt.links.new(tex('Diffuse.jpg', False).outputs[0], p.inputs['Base Color']); nt.links.new(tex('Rough.jpg', True).outputs[0], p.inputs['Roughness']); n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('nor_gl.jpg', True).outputs[0], n.inputs['Color']); nt.links.new(n.outputs[0], p.inputs['Normal'])
    return m
M = dict(oak=mat('oak', maps=AS + 'oak_veneer_01/'), tile=mat('tile', (.83, .82, .78), .12), grout=mat('grout', (.5, .48, .44), .95), chrome=mat('chrome', (.8, .8, .82), .07, 1), steel=mat('steel', (.56, .57, .58), .3, 1), paint=mat('paint', (.62, .64, .6), .45), cork=mat('cork', (.52, .33, .18), .9), dark=mat('dark', (.05, .05, .05), .5))
g = M['glass'] = bpy.data.materials.new('glass'); g.use_nodes = True; nt = g.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); mx = nt.nodes.new('ShaderNodeMixShader'); lp = nt.nodes.new('ShaderNodeLightPath'); gl = nt.nodes.new('ShaderNodeBsdfGlass'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.93, .96, .95, 1); gl.inputs['Roughness'].default_value = 0; ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MAXIMUM'; nt.links.new(lp.outputs['Is Shadow Ray'], ad.inputs[0]); nt.links.new(lp.outputs['Is Diffuse Ray'], ad.inputs[1]); nt.links.new(ad.outputs[0], mx.inputs[0]); nt.links.new(gl.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])

# ------------------------------------------------ building
COL = {}
def link(ob, group): bpy.context.collection.objects.link(ob) if ob.name not in bpy.context.collection.objects else None; COL.setdefault(group, []).append(ob); return ob
def mesh(name, verts, faces, m, group, uvs=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); ob = bpy.data.objects.new(name, me); me.materials.append(m)
    if uvs: l = me.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', uvs[lo.vertex_index]) for i, lo in enumerate(me.loops)]
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return link(ob, group)
def sel(*obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
def mod(ob, kind, **kw):
    q = ob.modifiers.new('m', kind)
    for k, v in kw.items(): setattr(q, k, v)
    sel(ob); bpy.ops.object.modifier_apply(modifier='m')
def box(name, x0, x1, y0, y1, z0, z1, m, group, bevel=.1, seg=3):
    v = [G(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; ob = mesh(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, group, smooth=False); sel(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    if bevel: mod(ob, 'BEVEL', width=bevel, segments=seg, limit_method='ANGLE')
    sel(ob); bpy.ops.object.shade_auto_smooth(angle=math.radians(40)) if False else ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons)); mod(ob, 'WEIGHTED_NORMAL', keep_sharp=False); return ob
def lathe(name, prof, m, group, at=(0, 0, 0), seg=96):
    v, f = [], []; n = len(prof)
    for i in range(seg):
        a = i / seg * math.tau
        for r, y in prof: v.append(G(at[0] + math.cos(a) * r, at[1] + y, at[2] + math.sin(a) * r))
    for i in range(seg):
        for j in range(n - 1): a, b = i * n + j, ((i + 1) % seg) * n + j; f.append((a, a + 1, b + 1, b))
    ob = mesh(name, v, f, m, group); sel(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0001); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); return ob
def tube(name, pts, r, m, group, res=24):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 10; c.resolution_u = res; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 4; c.use_fill_caps = True
    for p, q in zip(s.points, pts): p.co = (*G(*q), 1)
    ob = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(ob); sel(ob); bpy.ops.object.convert(target='MESH'); ob = bpy.context.object; ob.data.materials.clear(); ob.data.materials.append(m); COL.setdefault(group, []).append(ob); ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons)); return ob
LIB = {}
def asset(a, only=None):
    if a not in LIB: bpy.ops.import_scene.gltf(filepath=AS + a + '/' + a + '.gltf'); LIB[a] = list(bpy.context.selected_objects)
    return [o for o in LIB[a] if o.type == 'MESH' and (only is None or o.name in only)]
def place(a, name, x, y, z, yaw=0, group='props', extra=(), rot=None, scale=1):
    src = [o for o in asset(a) if o.name == name][0]; base = src.matrix_world.translation.copy(); out = []
    for n in (name, *extra):
        s = [o for o in asset(a) if o.name == n][0]; c = s.copy(); c.data = s.data.copy(); L = s.matrix_world.copy(); L.translation -= base; c.parent = None; c.matrix_world = Matrix.Translation(G(x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z') @ (rot or Matrix()) @ Matrix.Scale(100 * scale, 4) @ L; link(c, group); sel(c); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); out.append(c)
    return out

L, R, D, H = -45, 84, 46, 50; SK = (29, 57, 13, 44); HOLE = (71, 5.4, 6.2)   # mouse hole: middle, width, height                           # the worktop and the hole for the sink
# worktop: staves of oak glued together, a soft front edge
def top():
    import bmesh; obs = []; zs = [0]; c = box('cut', SK[0], SK[1], -9, 4, SK[2], SK[3], M['oak'], 'cut', 0); bm = bmesh.new(); bm.from_mesh(c.data); ed = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 5]; bmesh.ops.bevel(bm, geom=ed, offset=3, segments=10, affect='EDGES', profile=.5); bm.to_mesh(c.data); bm.free()
    while zs[-1] < D - .01: zs.append(min(D, zs[-1] + random.uniform(3.6, 5.2)) if D - zs[-1] > 6 else D)
    for a, b in zip(zs, zs[1:]):
        xs = [L - 2]; 
        while xs[-1] < R: xs.append(min(R + 2, xs[-1] + random.uniform(24, 46)))
        for p, q in zip(xs, xs[1:]):
            ou, ov, k = random.random(), random.random(), 1 / 62; ob = box('stave', p, q, -3.8, 0, a, b, M['oak'], 'top', .035, 2); uv = ob.data.uv_layers.new(name='UVMap'); fl = random.choice((1, -1))
            for i, lo in enumerate(ob.data.loops): v = ob.data.vertices[lo.vertex_index].co; n = ob.data.polygons[i // 4].normal if False else None; uv.data[i].uv = ((-v.y + (v.z if v.z < -.2 else 0)) * k + ou, v.x * k * fl + ov)
            if q > SK[0] and b > SK[2] and a < SK[3]: mod(ob, 'BOOLEAN', object=c, operation='DIFFERENCE', solver='EXACT'); ob.data.polygons.foreach_set('use_smooth', [False] * len(ob.data.polygons))
            obs.append(ob)
    sel(*obs); bpy.ops.object.join(); t = bpy.context.object; t.name = 'top'; COL['top'] = [t]; bpy.data.objects.remove(c); COL.pop('cut'); return t
# glazed tiles, each laid a little differently
def tiles(name, u0, u1, place_):
    w, h, gap = 15, 7.5, .22; obs = []; row = 0; y = -.0
    while y < H + 4:
        x = u0 - (w / 2 if row % 2 else 0) - 3
        while x < u1:
            a, b = max(x + gap / 2, u0), min(x + w - gap / 2, u1)
            if b - a > .6:
                n = 7; v, f, d = [], [], random.uniform(-.03, .03); tx, ty = random.uniform(-.0045, .0045), random.uniform(-.006, .006); sd = random.random() * 99
                xs = [a, a + .07, a + .2] + [a + .2 + (b - a - .4) * i / 10 for i in range(1, 10)] + [b - .2, b - .07, b]; ys = [y + gap / 2, y + gap / 2 + .07, y + gap / 2 + .2] + [y + gap / 2 + .2 + (h - gap - .4) * i / 6 for i in range(1, 6)] + [y + h - gap / 2 - .2, y + h - gap / 2 - .07, y + h - gap / 2]
                e = lambda i, n: (.0 if i in (0, n - 1) else .15 if i in (1, n - 2) else .2)
                for j, yy in enumerate(ys):
                    for i, xx in enumerate(xs): z = min(e(i, len(xs)), e(j, len(ys))) + d + (xx - (a + b) / 2) * tx + (yy - y - h / 2) * ty + .012 * noise.noise(Vector((xx * .35 + sd, yy * .35, sd))); v.append(place_(xx, yy, .1 + z))
                nx = len(xs)
                for j in range(len(ys) - 1):
                    for i in range(nx - 1): q = j * nx + i; f.append((q, q + 1, q + nx + 1, q + nx))
                obs.append(mesh('t', v, f, M['tile'], 'wall'))
            x += w
        y += h; row += 1
    return obs
def trim(o, off):
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if off(f.normal)], context='FACES'); bm.to_mesh(o.data); bm.free()
def walls():
    o = tiles('back', L, R + 2, lambda u, y, d: G(u, y, d)); p = tiles('left', 0, D + 2, lambda u, y, d: G(L + d, y, u)); [q.data.flip_normals() for q in p]
    o.append(box('gb', L - 1, R + 3, -2, H + 6, -2, .14, M['grout'], 'wall', 0)); o.append(box('gl', L - 2, L + .14, -2, H + 6, -2, D + 3, M['grout'], 'wall', 0)); o += p
    o.append(tube('bead1', [(L, .05, .22), (0, .05, .22), (20, .05, .22)], .28, M['grout'], 'wall', 2)); o.append(tube('bead2', [(L + .22, .05, 0), (L + .22, .05, 15), (L + .22, .05, 30), (L + .22, .05, D)], .28, M['grout'], 'wall', 2)); trim(o[-1], lambda n: n.x < -.05); trim(o[-2], lambda n: n.y > .05); trim([q for q in o if q.name.startswith('gb')][0], lambda n: n.y > -.5); trim([q for q in o if q.name.startswith('gl')][0], lambda n: n.x < .5); sel(*o); bpy.ops.object.join(); bpy.context.object.name = 'wall'; COL['wall'] = [bpy.context.object]
def mousehole():
    # bitten through the tiles: everything inside a rough arch is cut out, then a short plaster tunnel with a light at its end
    import bmesh; ob = COL['wall'][0]; hx, hw, hh = HOLE; random.seed(12); pts = []
    for i in range(25): a = math.pi * i / 24; k = random.uniform(.975, 1.025); pts.append((hx + math.cos(a) * hw / 2 * k, max(-.2, hh - hw / 2 + math.sin(a) * hw / 2 * k if 0 < i < 24 else -.2)))
    pts = [(hx + hw / 2, -.2), (hx + hw / 2 * 1.03, (hh - hw / 2) * .8)] + pts[1:-1] + [(hx - hw / 2 * 1.02, (hh - hw / 2) * .7), (hx - hw / 2, -.2)]
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    hull = []
    for p in sorted(pts):
        while len(hull) > 1 and cross(hull[-2], hull[-1], p) <= 0: hull.pop()
        hull.append(p)
    up_ = []
    for p in reversed(sorted(pts)):
        while len(up_) > 1 and cross(up_[-2], up_[-1], p) <= 0: up_.pop()
        up_.append(p)
    hull = hull[:-1] + up_[:-1]; n = len(hull); bm = bmesh.new(); bm.from_mesh(ob.data); near = lambda f: abs(f.calc_center_median().x - hx) < 60 and f.calc_center_median().y > -1 and f.calc_center_median().z < 60
    inside = [f for f in bm.faces if near(f) and min(v.co.x for v in f.verts) < hx + hw and max(v.co.x for v in f.verts) > hx - hw and min(v.co.z for v in f.verts) < hh + 1]
    for i in range(n):
        a, b = hull[i], hull[(i + 1) % n]; no = Vector((b[1] - a[1], 0, a[0] - b[0])); geo = list({e for f in inside for e in f.verts} | {e for f in inside for e in f.edges}) + inside; keep = set(inside); r = bmesh.ops.bisect_plane(bm, geom=geo, plane_co=(a[0], 0, a[1]), plane_no=no); fs = {g for g in r['geom'] if isinstance(g, bmesh.types.BMFace)}; inside = [f for f in fs if f.is_valid and (f.calc_center_median() - Vector((a[0], 0, a[1]))).dot(Vector((no.x, 0, no.z))) < 0]
    bmesh.ops.delete(bm, geom=inside, context='FACES'); bm.to_mesh(ob.data); bm.free()
    v, f, rings = [], [], [(-.34, 1), (-.1, .985), (.12, .99), (.3, 1.05), (.9, 1.03), (1.8, 1.08), (3, 1.04), (5, 1.1), (7.5, 1.05)]
    for k, (z, s) in enumerate(rings):
        for i, (x, y) in enumerate(hull): j = .1 * min(1, k) * noise.noise(Vector((x * .9, y * .9, z * 1.3 + 4))) * (1 + k * .5); v.append(G(hx + (x - hx) * (s + j), max(-.2, y * (s + j)), -z))
    for k in range(len(rings) - 1):
        for i in range(n): a, b = k * n + i, k * n + (i + 1) % n; f.append((a, b, b + n, a + n))
    f.append(tuple((len(rings) - 1) * n + i for i in range(n))); t = mesh('tunnel', v, f, mat('plaster', (.34, .29, .24), .95), 'metal', smooth=False); sel(t); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=True); bpy.ops.mesh.subdivide(number_cuts=3, fractal=.4); bpy.ops.object.mode_set(mode='OBJECT')
    # the broken edge of the tiles, and the seam along the floor on both sides of it
    v = [G(x, y, z) for z in (.335, -.3) for x, y in hull]; f = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]; e = mesh('rim', v, f, M['grout'], 'wall', smooth=False); sel(e); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=True); bpy.ops.object.mode_set(mode='OBJECT')
    for k, (a, b) in enumerate(((20, hx - hw / 2 - .05), (hx + hw / 2 + .05, R + 2))): e = tube('bead%d' % (k + 3), [(a, .05, .22), (a + (b - a) / 3, .05, .22), (a + (b - a) / 1.5, .05, .22), (b, .05, .22)], .28, M['grout'], 'wall', 2); trim(e, lambda n: n.y > .05)
    d = bpy.data.lights.new('home', 'POINT'); d.energy = 260; d.color = (1, .6, .25); d.shadow_soft_size = .5; o = bpy.data.objects.new('home', d); o.location = G(hx + .8, 3.4, -5.2); bpy.context.collection.objects.link(o)
COOK = None; HI = []
def cookie_mesh():
    import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1)
    for v in bm.verts:
        p = v.co.normalized(); a = math.atan2(p.y, p.x); rr = math.hypot(p.x, p.y); R0 = 2.62 + .13 * noise.noise(Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, 3))) + .05 * noise.noise(Vector((math.cos(a) * 6, math.sin(a) * 6, 9))); k = rr ** .62; flat = (1 - min(1, rr) ** 7); up = p.z > 0; x, y = p.x / (rr or 1) * k * R0, p.y / (rr or 1) * k * R0; z = (.52 if up else -.36) * (flat ** .5 if up else flat ** .35)
        if up: q = Vector((x, y, 0)); z += flat * (.12 * noise.noise(q * .9) + .085 * noise.noise(q * 2.6 + Vector((4, 0, 0))) + .04 * noise.noise(q * 6)); c = noise.voronoi(q * 1.15 + .25 * Vector((noise.noise(q * 2), noise.noise(q * 2 + Vector((9, 0, 0))), 0)))[0]; cr = max(0, 1 - (c[1] - c[0]) * 7); z -= .11 * cr * flat * (noise.noise(q * .6 + Vector((7, 7, 0))) > -.05)
        v.co = Vector((x, y, z))
    me = bpy.data.meshes.new('cookie'); bm.to_mesh(me); bm.free(); return me
def cookie_mat():
    m = mat('cookieP', rough=.8); nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); N, K = nt.nodes.new, nt.links.new; co = N('ShaderNodeTexCoord'); n1 = N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .9; n1.inputs['Detail'].default_value = 8; n2 = N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 9; n2.inputs['Detail'].default_value = 10; n2.inputs['Roughness'].default_value = .75; ge = N('ShaderNodeNewGeometry'); ra = N('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .33; ra.color_ramp.elements[0].color = (.19, .075, .022, 1); ra.color_ramp.elements[1].position = .66; ra.color_ramp.elements[1].color = (.62, .36, .15, 1); e = ra.color_ramp.elements.new(.48); e.color = (.42, .2, .065, 1); ad = N('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .45; mu = N('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; mu.inputs[1].default_value = .55
    for n in (n1, n2): K(co.outputs['Object'], n.inputs['Vector'])
    K(n2.outputs[0], ad.inputs[0]); K(mu.outputs[0], ad.inputs[2]); K(n1.outputs[0], mu.inputs[0]); mu.inputs[2].default_value = .0; cu = N('ShaderNodeMath'); cu.operation = 'MULTIPLY_ADD'; K(ge.outputs['Pointiness'], cu.inputs[0]); cu.inputs[1].default_value = 2.2; cu.inputs[2].default_value = -1.1; s = N('ShaderNodeMath'); K(ad.outputs[0], s.inputs[0]); K(cu.outputs[0], s.inputs[1]); K(s.outputs[0], ra.inputs[0]); K(ra.outputs[0], p.inputs['Base Color']); b = N('ShaderNodeBump'); b.inputs['Strength'].default_value = .55; b.inputs['Distance'].default_value = .12; n3 = N('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value = 5; n3.inputs['Detail'].default_value = 12; n3.inputs['Roughness'].default_value = .8; K(co.outputs['Object'], n3.inputs['Vector']); K(n3.outputs[0], b.inputs['Height']); K(b.outputs[0], p.inputs['Normal']); return m
def chips(me, m, seed):
    # chocolate pieces, half sunk in
    random.seed(seed); obs = [bpy.data.objects.new('cookie', me.copy())]; obs[0].data.materials.append(m); bpy.context.collection.objects.link(obs[0]); ch = M.setdefault('choc', mat('choc', (.045, .017, .008), .38))
    for i in range(13):
        import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); s = random.uniform(.24, .42); sd = random.random() * 50
        for v in bm.verts: d = v.co.copy(); q = 1 + .22 * noise.noise(d * 1.3 + Vector((sd, 0, 0))); mxv = max(abs(d.x), abs(d.y), abs(d.z)); v.co = d * q * (1 / mxv ** .5) * .8
        cm = bpy.data.meshes.new('c'); bm.to_mesh(cm); bm.free(); c = bpy.data.objects.new('c', cm); cm.materials.append(ch); r = 2.15 * math.sqrt((i + .5) / 13); a = i * 2.4 + random.uniform(-.4, .4); c.matrix_world = Matrix.Translation((math.cos(a) * r, math.sin(a) * r, .44 + random.uniform(-.06, .1) - .1 * (r / 2.2) ** 4)) @ Matrix.Rotation(random.random() * 6, 4, 'Z') @ Matrix.Rotation(random.uniform(-.5, .5), 4, 'X') @ Matrix.Diagonal((s, s * random.uniform(.8, 1.2), s * .75, 1)); bpy.context.collection.objects.link(c); obs.append(c)
    sel(*obs); bpy.ops.object.join(); o = bpy.context.object; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def put_cookie(x, y, z, tilt=(0, 0), yaw=0, group='props'):
    c = COOK.copy(); c.data = COOK.data.copy(); c.hide_render = False; link(c, group); c.matrix_world = Matrix.Translation(G(x, y, z)) @ Matrix.Rotation(tilt[0], 4, 'X') @ Matrix.Rotation(tilt[1], 4, 'Y') @ Matrix.Rotation(yaw, 4, 'Z'); sel(c); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return c
def settle(fall, still):
    bpy.ops.rigidbody.world_add(); rw = S.rigidbody_world; rw.substeps_per_frame = 20; rw.solver_iterations = 30; S.gravity = (0, 0, -98); rw.point_cache.frame_end = 130
    for o in still: sel(o); bpy.ops.rigidbody.object_add(type='PASSIVE'); o.rigid_body.collision_shape = 'MESH'; o.rigid_body.use_margin = True; o.rigid_body.collision_margin = .01; o.rigid_body.friction = .7
    for o in fall: sel(o); bpy.ops.rigidbody.object_add(type='ACTIVE'); o.rigid_body.collision_shape = 'CONVEX_HULL'; o.rigid_body.use_margin = True; o.rigid_body.collision_margin = .01; o.rigid_body.friction = .8; o.rigid_body.angular_damping = .4; o.rigid_body.linear_damping = .2
    for f in range(1, 131): S.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); ms = [o.evaluated_get(dg).matrix_world.copy() for o in fall]; bpy.ops.rigidbody.world_remove(); S.frame_set(1)
    for o, m in zip(fall, ms): sel(o); o.matrix_world = m; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
def teaspoon():
    # a steel teaspoon, 15 long, bowl at -y (game +z is the handle)
    v, f, n, k = [], [], 90, 24
    for i in range(n + 1):
        t = i / n; s = -7.9 + 15.8 * t; b = max(0, 1 - ((s + 5.35) / 2.62) ** 2) ** .5; hw = .24 + .42 * max(0, min(1, (s + 1) / 8)) ** 1.6 + .25 * max(0, 1 - abs(s + 2.6) / 1.2) ** 2; w = max(b * (1.62 - .1 * (s + 5.35)), hw if s > -3.2 else 0)
        if s > 7.0: w *= max(.02, 1 - ((s - 7.0) / .92) ** 2) ** .5
        w = max(w, .02); de = -.5 * b ** 1.5 if s < -2.7 else 0; zc = .28 * math.sin(max(0, min(1, (s + 2.8) / 10)) * math.pi) + .15 * max(0, (s - 4) / 4) ** 2
        for j in range(k): a = j / k * math.tau; ca, sa = math.cos(a), math.sin(a); th = .07 + .05 * max(0, 1 - abs(s + 2.2) / 3); u = ca; cup = de * (1 - abs(u) ** 2.2); v.append((w * ca, -s, zc + cup + th * (abs(sa) ** .6) * (1 if sa > 0 else -1)))
    for i in range(n):
        for j in range(k): a, b = i * k + j, i * k + (j + 1) % k; f.append((a, b, b + k, a + k))
    f.append(tuple(range(k))[::-1]); f.append(tuple(n * k + j for j in range(k))); me = bpy.data.meshes.new('teaspoon'); me.from_pydata(v, [], f); ob = bpy.data.objects.new('teaspoon', me); me.materials.append(M['steel']); link(ob, 'dyn'); sel(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return ob
def crumb_field():
    import bmesh; spots = [(-25, 32, 3.55, 9, 130, .28), (-15, 17, 0, 9, 70, .2), (2, 32, 0, 14, 130, .15), (17, 14, 0, 12, 70, .2), (-30, 21, 0, 9, 80, .2), (16, 34, 0, 16, 90, .12), (69, 9, 0, 9, 110, .17), (70, 30, 0, 14, 60, .12)]; bm = bmesh.new(); random.seed(8)
    for x, z, y, sp, n, sz in spots:
        for _ in range(n):
            a, r = random.random() * 6.283, abs(random.gauss(0, .5)) * sp; px, pz = x + math.cos(a) * r, z + math.sin(a) * r * .7; s = min(.42, sz * random.lognormvariate(-.5, .65))
            if pz < 1 or pz > D - 1 or px < L + 1 or px > R - 1 or SK[0] - 1 < px < SK[1] + 1: continue
            h = drop(px, pz); 
            if h is None or h > 4.6: continue
            t = bmesh.new(); bmesh.ops.create_icosphere(t, subdivisions=3 if s > .2 else 2 if s > .09 else 1, radius=1); sd = Vector((random.random() * 90, 0, 0)); R_ = Matrix.Rotation(random.random() * 6, 3, 'Z') @ Matrix.Rotation(random.random() * 6, 3, 'X')
            for v in t.verts: v.co = R_ @ (v.co * (1 + .6 * noise.noise(v.co * 1.3 + sd) + .34 * noise.noise(v.co * 2.9 + sd) + .13 * noise.noise(v.co * 7 + sd))) * s; v.co.z *= .75; v.co += Vector((px, -pz, h + s * .42))
            me = bpy.data.meshes.new('q'); t.to_mesh(me); t.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new('crumbs'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('crumbs', me); me.materials.append(mat('crumb', (.55, .33, .15), .85)); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); link(ob, 'crumbs')
def drop(x, z, y=13): dg = bpy.context.evaluated_depsgraph_get(); hit, p, *_ = S.ray_cast(dg, G(x, y, z), Vector((0, 0, -1)), distance=40); return p.z if hit else None

def scene():
    global COOK
    top(); walls(); mousehole(); box('cab', L - 2, R + 4, H, H + 12, -1, 33, M['paint'], 'metal', .12); box('lip', L - 2, R + 4, H - 1.4, H, 31, 33, M['paint'], 'metal', .1)
    # the sink: a basin of brushed steel under the worktop, the tap behind it
    import bmesh; b = box('sink', SK[0] - .5, SK[1] + .5, -19, -3.7, SK[2] - .5, SK[3] + .5, M['steel'], 'metal', 0); bm = bmesh.new(); bm.from_mesh(b.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z > .5], context='FACES'); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not e.is_boundary], offset=2.4, segments=8, affect='EDGES', profile=.5); bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.to_mesh(b.data); bm.free(); b.data.polygons.foreach_set('use_smooth', [True] * len(b.data.polygons))
    tx, tz = 37, 7; lathe('tapbase', [(0, 0), (2.7, 0), (2.7, .25), (2.55, .45), (2.1, .6), (1.75, 1), (1.7, 6.5), (1.78, 6.7), (1.78, 7.3), (1.7, 7.5), (1.25, 7.9), (0, 7.9)], M['chrome'], 'metal', (tx, 0, tz)); tube('tap', [(tx, 7.5, tz), (tx, 13, tz), (tx, 20, tz), (tx, 30, tz + 1), (tx, 33, tz + 9), (tx, 31, tz + 17), (tx, 24, tz + 18), (tx, 21.5, tz + 18)], 1.15, M['chrome'], 'metal'); lathe('nozzle', [(0, 0), (1.05, 0), (1.3, .15), (1.3, 1.7), (1.15, 1.9), (0, 1.9)], M['chrome'], 'metal', (tx, 20.4, tz + 18)); tube('lever', [(tx + 1.2, 5, tz), (tx + 2.4, 5.1, tz), (tx + 4, 5.6, tz), (tx + 7.4, 7.4, tz)], .5, M['chrome'], 'metal')
    COOK = chips(cookie_mesh(), cookie_mat(), 3); sel(COOK); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.01); bpy.ops.object.mode_set(mode='OBJECT')
    hi = COOK; hi.name = 'cookieHi'; lo = hi.copy(); lo.data = hi.data.copy(); bpy.context.collection.objects.link(lo); mod(lo, 'DECIMATE', ratio=.085); lo.data.materials.clear(); lo.data.materials.append(M.setdefault('cookie', mat('cookie', (.4, .2, .08), .8))); lo.data.polygons.foreach_set('material_index', [0] * len(lo.data.polygons)); COOK = lo; HI.append(hi); hi.location = (0, 0, -300); lo.hide_render = True; lo.location = (0, 0, -320)
    if 'cookie' not in STEPS and os.path.exists(OUT + 'cookie_color.png'): p = next(n for n in M['cookie'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); t = M['cookie'].node_tree.nodes.new('ShaderNodeTexImage'); t.image = img(OUT + 'cookie_color.png'); M['cookie'].node_tree.links.new(t.outputs[0], p.inputs['Base Color'])
    # cookie jar
    jx, jz = -33.5, 11.5; jar = lathe('jar', [(0, .05), (6.6, .05), (7.1, .25), (7.35, .7), (7.4, 11.8), (7.45, 12.1), (7.55, 12.3), (7.5, 12.55), (7.3, 12.65), (7.08, 12.5), (7.02, 12.1), (7, 1.3), (6.7, .9), (0, .85)], M['glass'], 'glass', (jx, 0, jz), 96); lathe('lid', [(0, 0), (5.6, 0), (5.72, .15), (5.95, 2), (6.5, 2.1), (6.6, 2.3), (6.6, 4.2), (6.45, 4.45), (0, 4.5)], M['cork'], 'props', (-19.6, 0, 6.9), 72)
    random.seed(4); fall = []
    for i in range(34): a = i * 2.4; r = 3.9 if i % 4 else .5; fall.append(put_cookie(0, 0, 0, (0, 0), 0, 'cookies')); fall[-1].location = G(jx + math.cos(a) * r, 3 + i * 1.25, jz + math.sin(a) * r); fall[-1].rotation_euler = (random.uniform(-.3, .3), random.uniform(-.3, .3), random.random() * 6)
    for i, n in enumerate(('tea_set_01_plate_large_circular_03',) * 3): place('tea_set_01', n, 17.4 + .15 * i, i * .62, 14 + .1 * i, .3 * i)
    for i, (x, z, h) in enumerate(((15.1, 13.1, 4), (19.8, 15.8, 4.1), (17.5, 13.5, 6))): c = put_cookie(0, 0, 0, (0, 0), 0, 'cookies'); c.location = G(x, h, z); c.rotation_euler = (.1 * i, .05, i * 1.9); fall.append(c)
    settle(fall, [jar, *[o for o in COL['props'] if 'plate' in o.name]])
    for o in fall[:34]:                                                          # a flat top layer to stand on
        if max(v.co.z for v in o.data.vertices) > 10.7 or max(math.hypot(v.co.x - jx, v.co.y + jz) for v in o.data.vertices) > 7.4: COL['cookies'].remove(o); bpy.data.objects.remove(o)
    for i in range(6): a = i * 1.2566 + .3; r = 4.25 if i < 5 else 0; put_cookie(jx + math.cos(a) * r, 11.05 + .22 * (i % 2) if i < 5 else 11.75, jz + math.sin(a) * r, (.06 * math.sin(i * 2.1), .06 * math.cos(i * 3.3)), i * 1.9, 'cookies')
    place('tea_set_01', 'tea_set_01_teapot_01', -3, 0, 10.8, 2.1, extra=('tea_set_01_teapot_01_lid',)); place('tea_set_01', 'tea_set_01_saucer_circular_04', 75.5, 0, 31, .2); place('tea_set_01', 'tea_set_01_cup_small_01', 75.5, .75, 31, -2.3)
    place('wooden_cutting_board', 'wooden_cutting_board', -25, 0, 33.6, .05, scale=.82); hb = drop(-24, 31); place('croissant', 'croissant', -17.6, hb - .1, 32.6, .45, scale=.92); place('lemon', 'lemon', 64.5, 3.3, 39.5, .8, rot=Matrix.Rotation(1.57, 4, 'X')); place('food_kiwi_01', 'food_kiwi_01', 80, 3.25, 11, 2.2, group='cookies', rot=Matrix.Rotation(1.5, 4, 'Y'))
    for o in (COL['props'][-1], COL['cookies'][-1]): o.location.z -= min((v.co.z for v in o.data.vertices)); sel(o); bpy.ops.object.transform_apply(location=True)
    sp = place('wooden_spoon', 'wooden_spoon', 43, .1, 28, 1.52)[0]; xs = [v.co.x for v in sp.data.vertices]; k = 36 / (max(xs) - min(xs)); mid = (max(xs) + min(xs)) / 2; lo = min(v.co.z for v in sp.data.vertices); [setattr(v, 'co', Vector(((v.co.x - mid) * k + 43.2, (v.co.y + 28) * k - 28, (v.co.z - lo) * k + .02))) for v in sp.data.vertices]; print('SPOON', k, lo); place('wine_bottles_01', 'wine_bottles_01_burgundy', 52.5, 0, 6, .5); crumb_field(); teaspoon()
    # light: a small warm lamp under the cupboard (the one that throws the sharp shadows), a second one far right, the dark room with its lit door
    def lamp(n, x, z, w, col, r=2.1): d = bpy.data.lights.new(n, 'AREA'); d.shape = 'DISK'; d.size = r * 2; d.energy = w; d.color = col; o = bpy.data.objects.new(n, d); o.location = G(x, H - .35, z); bpy.context.collection.objects.link(o); return o
    warm = (1, .68, .38); lamp('key', -9, 21, 26000, warm); lamp('fill', 36, 17, 9000, warm); lamp('fill2', 72, 19, 11000, warm)
    for x, z in ((-9, 21), (36, 17), (72, 19)): lathe('puck', [(0, 0), (2.9, 0), (3.1, .1), (3.1, .3), (0, .3)], M['chrome'], 'metal', (x, H - .3, z), 48)
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND'); e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(AS + 'fireplace/fireplace.hdr'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(WROT)); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0]); hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = .42; mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; mu.inputs[7].default_value = (.62, .84, 1.35, 1); nt.links.new(e.outputs[0], hs.inputs['Color']); nt.links.new(hs.outputs[0], mu.inputs[6]); nt.links.new(mu.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = WPOW
WROT, WPOW = 0, 1.0
def view(name, cam, to, fov=50, w=1280, h=720, spp=96, fs=0, focus=None):
    c = bpy.data.cameras.new('c'); c.angle = math.radians(fov * w / h * .82); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = G(*cam); o.rotation_euler = (G(*to) - G(*cam)).to_track_quat('-Z', 'Y').to_euler(); S.camera = o; S.render.resolution_x, S.render.resolution_y = w, h; S.cycles.samples = spp; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = EXPO; S.render.image_settings.file_format = 'JPEG'; S.render.filepath = OUT + name + '.jpg'; bpy.ops.render.render(write_still=True)
EXPO = -1.0
scene(); print('SCENE', {k: (len(v), sum(len(o.data.polygons) for o in v)) for k, v in COL.items()})
if 'view' in STEPS: view('v1', (22, 9, 43), (-14, 6, 14), 62); view('v2', (20, 46, 110), (20, 6, 14), 62); view('v3', (60, 5, 30), (72, 3, 2), 56); view('v4', (-3, 21, 20), (-36, 9, 10), 56)
exec(open(HERE + '/bake.py').read()) if os.path.exists(HERE + '/bake.py') else None
