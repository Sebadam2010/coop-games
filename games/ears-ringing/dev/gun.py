# the revolver and two gloved hands. blender -b -P dev/gun.py -- mdl/gun.glb preview.png
import bpy, bmesh, math, sys
from mathutils import Vector as V
out, prev = sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True); C=bpy.context; D=bpy.data
def mat(n,c,m,r):
    a=D.materials.new(n); a.use_nodes=True; b=a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Metallic'].default_value=m; b.inputs['Roughness'].default_value=r; return a
steel=mat('steel',(.10,.105,.115),.9,.34); worn=mat('worn',(.34,.33,.31),.95,.3); wood=mat('grip',(.10,.045,.022),0,.45); leather=mat('leather',(.105,.066,.04),0,.62); cloth=mat('cloth',(.13,.125,.095),0,.95); brass=mat('brass',(.55,.36,.12),1,.3)
def obj(n,bm,m,bev=0,seg=2,smooth=True):
    me=D.meshes.new(n); bm.to_mesh(me); bm.free(); o=D.objects.new(n,me); C.collection.objects.link(o); me.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=.5; b.harden_normals=False
    for p in me.polygons: p.use_smooth=smooth
    return o
def box(n,x,y,z,m,bev=.001):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=V(((x[0]+x[1])/2+v.co.x*(x[1]-x[0]),(y[0]+y[1])/2+v.co.y*(y[1]-y[0]),(z[0]+z[1])/2+v.co.z*(z[1]-z[0])))
    return obj(n,bm,m,bev)
def cyl(n,y0,y1,x,z,r0,r1,m,seg=48,bev=0,rot=0):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r0,radius2=r1,depth=1)
    for v in bm.verts:
        a=math.atan2(v.co.y,v.co.x)+rot; r=math.hypot(v.co.x,v.co.y); v.co=V((x+r*math.cos(a),y0+(v.co.z+.5)*(y1-y0),z+r*math.sin(a)))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return obj(n,bm,m,bev)
def side(n,pts,t,m,bev=.0015):  # a shape seen from the side, pulled out to thickness t
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((-t/2,y,z)) for y,z in pts]); r=bmesh.ops.extrude_face_region(bm,geom=[f])
    for v in [g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]: v.co.x=t/2
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return obj(n,bm,m,bev,3)
def cut(o,c):
    b=o.modifiers.new('c','BOOLEAN'); b.object=c; b.operation='DIFFERENCE'; b.solver='EXACT'; c.hide_render=True; return o
AX=.030 # height of the barrel; the cylinder turns at CZ
CZ=.0205
body=[]
bar=cyl('barrel',.050,.178,0,AX,.0112,.0098,steel,8,.0008,math.pi/8); bore=cyl('bore',.12,.19,0,AX,.0057,.0057,steel,24); cut(bar,bore); body+=[bar]
body+=[box('rib',(-.0042,.0042),(.048,.176),(AX+.0085,AX+.0135),steel), side('sight',[(.158,AX+.013),(.174,AX+.013),(.171,AX+.0235),(.166,AX+.0235)],.0024,steel,.0005)]
body+=[side('lug',[(.050,.022),(.118,.0225),(.104,.013),(.088,.007),(.050,.0035)],.0125,steel,.002), cyl('rod',.100,.136,0,.0165,.0032,.0032,worn,16,.0006)]
body+=[side('strap',[(-.006,.0435),(.052,.0435),(.052,.0385),(.046,.0375),(.0,.0375),(-.006,.036)],.0145,steel), side('under',[(-.004,.0005),(.052,.0035),(.052,-.004),(.03,-.0075),(-.004,-.009)],.0145,steel)]
body+=[side('frame',[(-.003,.0435),(-.003,-.011),(-.014,-.018),(-.030,-.016),(-.044,.002),(-.043,.014),(-.030,.026),(-.018,.037),(-.010,.0435)],.0165,steel,.003), cyl('shield',-.008,-.002,0,CZ,.0185,.0205,steel,48,.001)]
for x in (-.0125,.0125): body.append(box('latch',(x-.0015,x+.0015),(-.022,.012),(.033,.0385),worn,.0008))
# grip: rounded slices along a bent line
bm=bmesh.new(); rings=[]
for y,z,a,b in [(-.030,.008,.0115,.014),(-.037,-.006,.0125,.0155),(-.043,-.024,.0135,.0165),(-.049,-.045,.0148,.018),(-.057,-.066,.0162,.0205),(-.066,-.084,.0172,.0228),(-.071,-.093,.0165,.021),(-.073,-.0965,.011,.014)]:
    rings.append([bm.verts.new((a*math.copysign(abs(math.cos(t))**.8,math.cos(t)),y+b*math.sin(t),z-.25*b*math.sin(t))) for t in [i/24*math.tau for i in range(24)]])
for p,q in zip(rings,rings[1:]):
    for i in range(24): bm.faces.new((p[i],p[(i+1)%24],q[(i+1)%24],q[i]))
bm.faces.new(rings[-1]); bm.faces.new(rings[0]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); g=obj('grip',bm,wood); body.append(g)
t=bmesh.new(); bmesh.ops.create_uvsphere(t,u_segments=16,v_segments=8,radius=.004)
for v in t.verts: v.co=V((v.co.x*4.1,-.049+v.co.y,-.046+v.co.z))
body.append(obj('screw',t,worn))
cu=D.curves.new('guard','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0021; cu.bevel_resolution=3; sp=cu.splines.new('BEZIER'); P=[(.030,-.006),(.029,-.022),(.012,-.031),(-.010,-.028),(-.022,-.016)]; sp.bezier_points.add(len(P)-1)
for b,(y,z) in zip(sp.bezier_points,P): b.co=(0,y,z); b.handle_left_type=b.handle_right_type='AUTO'
go=D.objects.new('guard',cu); C.collection.objects.link(go); cu.materials.append(steel); C.view_layer.objects.active=go; go.select_set(True); bpy.ops.object.convert(target='MESH'); body.append(C.object); bpy.ops.object.select_all(action='DESELECT')
# cylinder with flutes and six chambers
cy=cyl('cylinder',.001,.047,0,CZ,.0212,.0208,worn,64,.0011)
for i in range(6):
    a=i/6*math.tau+math.pi/2; h=cyl('h%d'%i,-.01,.06,.0132*math.cos(a),CZ+.0132*math.sin(a),.0056,.0056,worn,24); cut(cy,h)
    a+=math.pi/6; f=cyl('f%d'%i,.017,.07,.0262*math.cos(a),CZ+.0262*math.sin(a),.0068,.0068,worn,24); cut(cy,f)
ham=side('hammer',[(-.020,.030),(-.011,.038),(-.011,.047),(-.016,.049),(-.022,.0535),(-.031,.055),(-.033,.052),(-.026,.047),(-.024,.038),(-.030,.030)],.0075,worn,.001)
tri=side('trigger',[(.004,-.007),(.010,-.007),(.0115,-.015),(.0155,-.0235),(.0125,-.0245),(.007,-.017)],.006,worn,.001)
cart=cyl('round',0,.030,0,0,.0054,.0054,brass,20,.0004); cart2=cyl('rim',0,.0014,0,0,.0066,.0066,brass,20,.0002); slug=cyl('slug',.030,.041,0,0,.0052,.0018,worn,20,.001)
def join(n,os,org=(0,0,0)):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os:
        C.view_layer.objects.active=o; o.select_set(True)
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        o.select_set(False)
    for o in os: o.select_set(True)
    C.view_layer.objects.active=os[0]
    if len(os)>1: bpy.ops.object.join()
    o=C.object; o.name=n; C.scene.cursor.location=org; bpy.ops.object.origin_set(type='ORIGIN_CURSOR'); bpy.ops.object.shade_auto_smooth(angle=.6); [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(o.modifiers)]; return o
parts=[join('gun',body),join('cyl',[cy],(0,0,CZ)),join('hammer',[ham],(0,-.022,.030)),join('trigger',[tri],(0,.006,-.006)),join('round',[cart,cart2,slug])]
for o in list(D.objects):
    if o not in parts: D.objects.remove(o)
# ---- hands: fingers as chains of balls, grown together
def hand(n,chains,sleeve,flip=1):
    bm=bmesh.new()
    def ball(c,r,s=10):
        q=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=r)
        for v in q['verts']: v.co+=c
    for ch in chains:
        for (a,ra),(b,rb) in zip(ch,ch[1:]):
            a=V(a); b=V(b); k=max(2,int((b-a).length/.0022))
            for i in range(k+1): t=i/k; ball(a.lerp(b,t),ra+(rb-ra)*t)
    for v in bm.verts: v.co.x*=flip
    if flip<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    o=obj(n,bm,leather); C.view_layer.objects.active=o; o.select_set(True); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.0021; r.use_smooth_shade=True; s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=5; d=o.modifiers.new('d','DECIMATE'); d.ratio=.28
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    # seams and creases: a little noise
    a,b=[V(q) for q in sleeve]; a.x*=flip; b.x*=flip; ax=(b-a).normalized(); u=ax.orthogonal().normalized(); w=ax.cross(u); bm=bmesh.new(); rings=[]
    for i in range(23):
        t=i/22; rr=.0335+.014*t+(.0035 if i in(0,1) else 0)+.0028*math.sin(i*1.7)*min(1,t*4); c=a.lerp(b,t); rings.append([bm.verts.new(c+(u*math.cos(k)+w*math.sin(k))*(rr+.0024*math.sin(k*3+i*.9)+.0016*math.sin(k*7-i*1.6))) for k in [j/40*math.tau for j in range(40)]])
    inn=[bm.verts.new(a+ax*.01+(u*math.cos(k)+w*math.sin(k))*.027) for k in [j/40*math.tau for j in range(40)]]; rings.insert(0,inn)
    for p,q in zip(rings,rings[1:]):
        for i in range(40): bm.faces.new((p[i],p[(i+1)%40],q[(i+1)%40],q[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); sl=obj(n+'s',bm,cloth); bpy.ops.object.select_all(action='DESELECT'); sl.select_set(True); o.select_set(True); C.view_layer.objects.active=o; bpy.ops.object.join(); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.01); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); return o
W=(.020,-.128,-.046); k=.0102
right=[[(W,.024),((.031,-.040,.000),.0135)],[(W,.024),((.0345,-.046,-.022),.0135)],[(W,.024),((.034,-.053,-.044),.013)],[(W,.024),((.030,-.062,-.064),.012)],[((.020,-.095,-.03),.021),((.018,-.085,-.045),.021)],
 [((.031,-.040,.000),.0125),((.0255,.000,-.004),k),((.0175,.020,-.012),.0094),((.003,.0205,-.0175),.0086)],
 [((.0345,-.046,-.022),.0125),((.0285,-.008,-.028),k+.0006),((.004,.0005,-.032),.0102),((-.0205,-.020,-.034),.0092)],
 [((.034,-.053,-.044),.0122),((.0295,-.016,-.049),k+.0004),((.005,-.0065,-.053),.0100),((-.0215,-.028,-.054),.0090)],
 [((.030,-.062,-.064),.0112),((.0275,-.029,-.070),.0094),((.006,-.018,-.073),.0090),((-.0195,-.036,-.073),.0082)],
 [((.016,-.105,-.028),.0175),((.000,-.075,-.004),.0135),((-.0185,-.047,.006),.0112),((-.0225,-.016,.004),.0098)]]
R=hand('handR',right,((.022,-.135,-.050),(.080,-.44,-.20)))
W=(.016,-.108,-.040)
left=[[(W,.023),((.020,-.034,.006),.0125)],[(W,.023),((.030,-.040,-.012),.013)],[(W,.023),((.034,-.048,-.030),.0125)],[(W,.023),((.033,-.058,-.047),.0115)],[((.014,-.075,-.02),.020),((.018,-.075,-.035),.019)],
 [((.020,-.034,.006),.0118),((.013,.002,.016),.0100),((.0055,.012,-.002),.0088),((.003,.006,-.012),.0076)],
 [((.030,-.040,-.012),.0118),((.027,-.002,-.010),.0102),((.012,.004,-.028),.0096),((.006,-.016,-.033),.0086)],
 [((.034,-.048,-.030),.0112),((.032,-.011,-.030),.0098),((.016,-.006,-.047),.0093),((.010,-.026,-.050),.0084)],
 [((.033,-.058,-.047),.0104),((.030,-.026,-.050),.009),((.017,-.021,-.063),.0085),((.012,-.038,-.064),.0078)],
 [((.006,-.085,-.022),.016),((-.010,-.050,-.012),.0125),((-.010,-.020,-.010),.0105),((-.002,.000,-.012),.0085)]]
L=hand('handL',left,((.017,-.115,-.043),(.06,-.40,-.19)),-1)
for o in D.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,export_apply=True,export_animations=False)
print('TRIS',{o.name:len(o.data.polygons) for o in D.objects})
if prev:
    L.location=(-.17,0,0); s=C.scene; s.render.engine='BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'; w=D.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.12,.13,.15,1)
    for p,e in [((-.3,-.3,.5),7),((.5,.2,.3),4)]: l=D.lights.new('l','AREA'); l.energy=e; l.size=.3; o=D.objects.new('l',l); o.location=p; o.rotation_euler=(V((0,0,0))-V(p)).to_track_quat('-Z','Y').to_euler(); C.collection.objects.link(o)
    cam=D.cameras.new('c'); co=D.objects.new('c',cam); C.collection.objects.link(co); s.camera=co; cam.lens=60; s.render.resolution_x=900; s.render.resolution_y=600
    for i,(p,t) in enumerate([((-.30,-.18,.16),(-.02,0,-.01)),((.34,.05,.10),(0,0,-.02)),((-.12,-.42,.2),(-.06,0,-.02))]): co.location=p; co.rotation_euler=(V(t)-V(p)).to_track_quat('-Z','Y').to_euler(); s.render.filepath=prev.replace('.png',f'{i}.png'); bpy.ops.render.render(write_still=True)
