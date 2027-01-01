# second half of kitchen.py: textures of our own things, light maps, the picture of the surroundings, heights, the file for the page
import numpy as np
def raw(im): a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)
def target(m, im):
    nt = m.node_tree; n = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = im; n.select = True; nt.nodes.active = n
def pbsdf(m): return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
S.render.bake.margin = 6
if 'cookie' in STEPS:
    hi, lo = HI[0], COOK; lo.hide_render = False; lo.location = hi.location; S.cycles.samples = 32
    for k, t in (('color', 'DIFFUSE'), ('normal', 'NORMAL')):
        im = bpy.data.images.new('c' + k, 1536, 1536, float_buffer=False); im.colorspace_settings.name = 'sRGB' if k == 'color' else 'Non-Color'; target(M['cookie'], im); sel(hi, lo); bpy.context.view_layer.objects.active = lo; bpy.ops.object.bake(type=t, pass_filter={'COLOR'} if t == 'DIFFUSE' else set(), use_selected_to_active=True, cage_extrusion=.12, max_ray_distance=.3); im.filepath_raw = OUT + 'cookie_' + k + '.png'; im.file_format = 'PNG'; im.save(); print('BAKED cookie', k)
def join(g, name):
    sel(*COL[g]); bpy.ops.object.join() if len(COL[g]) > 1 else None; o = bpy.context.object; o.name = name; COL[g] = [o]; return o
if 'light' in STEPS or 'export' in STEPS:
    for g in ('top', 'wall', 'metal', 'props', 'cookies', 'crumbs'):
        o = join(g, g)
        if g == 'metal': sel(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT'); [setattr(p, 'select', p.area > 30) for p in o.data.polygons]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.subdivide(number_cuts=14); bpy.ops.object.mode_set(mode='OBJECT')
    # light map places
    t = COL['top'][0]; l = t.data.uv_layers.new(name='LM'); [setattr(l.data[i], 'uv', ((t.data.vertices[q.vertex_index].co.x - (L - 2)) / (R + 4 - L), (-t.data.vertices[q.vertex_index].co.y) / D)) for i, q in enumerate(t.data.loops)]
    w = COL['wall'][0]; l = w.data.uv_layers.new(name='LM'); me = w.data
    for p in me.polygons:
        gr = me.materials[p.material_index].name == 'grout'; left = all(me.vertices[i].co.x < L + .6 for i in p.vertices)
        for i in p.loop_indices: v = me.vertices[me.loops[i].vertex_index].co; l.data[i].uv = ((-v.y + 2) / 232 + (.23 if gr else 0), .5 + (v.z + 2) / 120) if left else ((v.x - L + 2) / 232 + .47, .5 + (v.z + 2) / 120) if gr else ((v.x - L + 2) / 116, (v.z + 2) / 120)
    o = COL['props'][0]; l = o.data.uv_layers.new(name='LM'); o.data.uv_layers.active = l; sel(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0022, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
RANGE = 6.0
if 'light' in STEPS:
    for m in bpy.data.materials:                                            # only the diffuse part is baked: metal counts as plain
        p = pbsdf(m) if m.node_tree else None
        if p:
            for k in ('Metallic', 'Specular IOR Level', 'Transmission Weight', 'Coat Weight'):
                for q in list(p.inputs[k].links): m.node_tree.links.remove(q)
                p.inputs[k].default_value = 0
    for o in COL.get('dyn', []): o.hide_render = True
    key, fill, bg = bpy.data.objects['key'], bpy.data.objects['fill'], next(n for n in S.world.node_tree.nodes if n.type == 'BACKGROUND'); S.cycles.use_denoising = False; enc = lambda a: (np.clip(a / RANGE, 0, 1) ** (1 / 2.4) * 255 + .5 + np.random.uniform(-.5, .5, a.shape) * .8).clip(0, 255).astype(np.uint8)
    def run(o, tgt, size=None, tiles=None):
        out = []
        if size: im = bpy.data.images.new('LM' + o.name, *size, float_buffer=True); [target(m, im) for m in o.data.materials if m]; o.data.uv_layers.active = o.data.uv_layers['LM']
        else: at = o.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at
        for ph in ('key', 'all'):
            fill.hide_render = ph == 'key'; bg.inputs[1].default_value = 0 if ph == 'key' else WPOW; S.cycles.samples = SPP if ph == 'all' else max(64, SPP // 3); sel(o); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT'} if ph == 'key' else {'DIRECT', 'INDIRECT'}, target='IMAGE_TEXTURES' if size else 'VERTEX_COLORS', margin=8)
            if size: a = raw(im)[:, :, :3].copy()
            else: a = np.empty(len(at.data) * 4, np.float32); at.data.foreach_get('color', a); a = a.reshape(-1, 4)[:, :3].copy()
            out.append(a); print('BAKED', o.name, ph, a.shape, a.mean(), np.percentile(a, 99.5), flush=True)
        k, r = out; kl = k @ np.array([.2126, .7152, .0722], np.float32) * 1.0; rest = np.maximum(0, r - k); return kl, rest
    K = {}
    for g, size in (('top', (3584, 1536)), ('wall', (2048, 2048)), ('props', (3072, 3072)), ('cookies', None), ('crumbs', None), ('metal', None)):
        if os.environ.get('ONLY') and g not in os.environ['ONLY'].split(','): K.update({g: size} if size else {}); continue
        o = COL[g][0]; kl, rest = run(o, None, size)
        if size: np.dstack([rest, kl]).astype(np.float16).tofile(OUT + f'lm_{g}.f16'); K[g] = size
        else: a = np.ones((len(kl), 4), np.float32); a[:, :3] = np.clip(rest / RANGE, 0, 1) ** (1 / 2.4); a[:, 3] = np.clip(kl / RANGE, 0, 1) ** (1 / 2.4); o.data.color_attributes['light'].data.foreach_set('color', a.ravel()); np.save(OUT + f'vc_{g}.npy', a)
    json.dump({'range': RANGE, 'size': K}, open(OUT + 'lm.json', 'w'))
elif 'export' in STEPS:
    for g in ('cookies', 'crumbs', 'metal'):
        if os.path.exists(OUT + f'vc_{g}.npy'): a = np.load(OUT + f'vc_{g}.npy'); o = COL[g][0]; at = o.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', a.ravel())
if 'height' in STEPS:
    for o in COL['glass'] + COL['metal'] + COL.get('dyn', []): o.hide_viewport = True
    bpy.context.view_layer.update(); st = .25; W, N_ = int((R - L) / st) + 1, int(D / st) + 1; a = np.zeros((N_, W), np.uint8)
    for j in range(N_):
        for i in range(W): h = drop(L + i * st, j * st, 15.8); a[j, i] = 0 if h is None or h < .06 else min(255, round(h * 16))
    a[a >= 251] = 0; open(OUT + 'heights.json', 'w').write(json.dumps({'w': W, 'n': N_, 's': st, 'x': L, 'h': base64.b64encode(a.tobytes()).decode()})); print('HEIGHTS', a.max() / 16)
if 'env' in STEPS:
    for g in ('props', 'cookies', 'crumbs', 'glass', 'dyn'):
        for o in COL.get(g, []): o.hide_render = True
    c = bpy.data.cameras.new('p'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o = bpy.data.objects.new('p', c); bpy.context.collection.objects.link(o); o.location = G(-4, 7, 27); o.rotation_euler = (math.pi / 2, 0, 0); S.camera = o; S.render.resolution_x, S.render.resolution_y = 2048, 1024; S.cycles.samples = 512; S.cycles.use_denoising = True; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.filepath = OUT + 'env.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(OUT + 'env.exr'); a = raw(im)[:, :, :3]; a.astype(np.float16).tofile(OUT + 'env.f16'); print('ENV', a.mean(), a.max())
if 'export' in STEPS:
    def out(name, obs):
        sel(*obs)
        for o in obs: o.hide_viewport = False; o.hide_render = False
        bpy.ops.export_scene.gltf(filepath=OUT + name + '.glb', use_selection=True, export_image_format='NONE', export_yup=True, export_apply=True, export_vertex_color='NAME', export_vertex_color_name='light', export_all_vertex_colors=False, export_tangents=False, export_animations=False, export_cameras=False, export_lights=False); print('EXPORT', name, os.path.getsize(OUT + name + '.glb'))
    out('kitchen', [COL[g][0] for g in ('top', 'wall', 'metal', 'props', 'cookies', 'crumbs')] + COL['glass']); COOK.location = (0, 0, 0); COOK.name = 'cookie'; out('dyn', COL['dyn'] + [COOK])
