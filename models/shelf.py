# What the jar shelf (src/scripts/hive/shelf.ts) stands on: the wall, a board, the rack's
# rail and its tasting bottles. The woods are shed.py's, the glass and light jar.py's.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/shelf.py -- out=<dir> [only=wall,board,rail,vial]
#   bun models/shelf-sheet.ts <dir>    puts them in public/assets/hive/shelf/
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))
want=[a.split('=',1)[1] for a in sys.argv if a.startswith('only=')]
want=want[0].split(',') if want else ['wall','board','rail','vial']
out=[a.split('=',1)[1] for a in sys.argv if a.startswith('out=')][0]
def base():
    global __file__
    __file__=HERE+'/shed.py'
    sys.argv=['x','--','out='+out,'spp=64']
    exec(open(__file__).read().split('# ---- the room:')[0],globals())
def render(name,w,h):
    sc.render.resolution_x,sc.render.resolution_y=w,h
    sc.render.filepath=f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
def light(loc,look,size,power,col,sy=None):
    l=bpy.data.lights.new('l','AREA');l.energy=power;l.color=col;l.size=size
    if sy: l.shape='RECTANGLE';l.size_y=sy
    o=bpy.data.objects.new('l',l);coll.objects.link(o);o.location=loc;o.rotation_euler=(V(look)-V(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o
def camera(loc,rx,scale):
    cam=bpy.data.cameras.new('cam');cam.type='ORTHO';cam.ortho_scale=scale;co=bpy.data.objects.new('cam',cam);coll.objects.link(co);sc.camera=co;co.location=loc;co.rotation_euler=(math.radians(rx),0,0)
def world():
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.024,.02,1)
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
if 'wall' in want:
    base();world();sc.view_settings.exposure=.2
    x=-1.2
    while x<1.2:
        w=rnd.uniform(.15,.2);box(x+w/2,0,0,w-.006,.03,3,W_WALL,.004);x+=w
    light((0,-3,.6),(0,0,0),3,48,(1,.78,.54))
    camera((0,-4,0),90,2.0);render('wall',1500,1500)
for nm,wd,dep in (('board','W_BENCH',.19),('rail','W_NEW',.05)):
    if nm in want:
        base();world();sc.view_settings.exposure=.25 if nm=='board' else -.15
        box(0,0,0,4.4,dep,.036 if nm=='board' else .075,globals()[wd],.005)
        light((0,-1.6,1.7),(0,0,0),4,70,(1,.78,.52),.8);light((0,-2.5,-.3),(0,0,0),3,8,(1,.75,.5))
        camera((0,-4*math.cos(math.radians(9)),4*math.sin(math.radians(9))),81,3.0);render(nm,3900,96 if nm=='board' else 114)
if 'vial' in want:
    base()
    for o in proto:o.hide_render=True
    # the jar's own light, from the rest of jar.py
    j=open(REPO+'/models/jar.py').read().split('# ---- light:')[1].split('def shoot')[0]
    exec('# '+j,globals())
    OUT_=smooth([(0,.03),(.34,.03),(.47,.05),(.52,.14),(.53,.4),(.53,1.2),(.52,1.62),(.44,1.84),(.31,1.95),(.28,2.02),(.28,2.12),(.34,2.17),(.34,2.24),(.29,2.27)])
    IN_=smooth([(.23,2.24),(.22,2.0),(.3,1.88),(.42,1.72),(.465,1.55),(.465,1.0),(.465,.3),(.42,.17),(.3,.14),(0,.14)])
    gl=lathe('v',OUT_+IN_);gl.data.materials.append(g)
    cork=mat('cork',Base_Color=(.48,.30,.15,1),Roughness=.95);t=cork.node_tree;no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=9;no.inputs['Detail'].default_value=8;rp=t.nodes.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].position=.36;rp.color_ramp.elements[0].color=(.14,.07,.03,1);rp.color_ramp.elements[1].position=.5;rp.color_ramp.elements[1].color=(.52,.33,.17,1);t.links.new(no.outputs[0],rp.inputs[0]);t.links.new(rp.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
    ck=lathe('ck',[(0,2.0),(.215,2.0),(.225,2.2),(.27,2.24),(.275,2.5),(.255,2.53),(0,2.535)]);ck.data.materials.append(cork)
    m=mat('hv',Base_Color=(1,1,1,1),Roughness=0,IOR=1.36,Transmission_Weight=1);t=m.node_tree;ab=t.nodes.new('ShaderNodeVolumeAbsorption');ab.inputs['Color'].default_value=(1,.95,.86,1);ab.inputs['Density'].default_value=1.1;t.links.new(ab.outputs[0],t.nodes['Material Output'].inputs['Volume'])
    def ins(z):
        p=sorted(IN_,key=lambda q:q[1])
        for (a,b),(c,d) in zip(p,p[1:]):
            if b<=z<=d and d>b:return a+(c-a)*(z-b)/(d-b)
        return .465
    top=1.78;r=ins(top)+.004
    hn=lathe('hn',[(0,.145)]+[(a+.004,z) for a,z in sorted(IN_,key=lambda q:q[1]) if .145<z<top-.03]+[(r,top+.02),(r-.05,top-.005),(0,top-.015)]);hn.data.materials.append(m)
    cam.lens=85;co.location=(0,-9.4,2.35)
    sc.render.resolution_percentage=100
    cam.sensor_fit='VERTICAL';cam.sensor_height=24;cam.lens=24*9.5/2.8;co.rotation_euler=(math.radians(90-6.4),0,0);co.location=(0,-9.4,2.33)
    back.data.size=1.5;back.location.z=.7;back.data.size_y=2;back.rotation_euler=(math.radians(-90),0,0);back.data.energy=12
    render('vfull',170,360)
    hn.hide_render=True;back.hide_render=True;sc.cycles.film_transparent_glass=True;render('vempty',170,360)
    e=mat('em');b=e.node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=(1,1,1,1);b.inputs['Emission Strength'].default_value=1;b.inputs['Base Color'].default_value=(0,0,0,1)
    hn.data.materials[0]=e;hn.hide_render=False;gl.hide_render=ck.hide_render=True
    for l in (key,fill,rim):l.hide_render=True
    render('vmask',170,360)
