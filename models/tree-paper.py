# The family tree's drawing paper: cream, with fibres, a few soft stains and darker edges. How to run it is in models/tree.py
import bpy, sys
OUT = sys.argv[-1]; bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False
bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.scale = (1, 1.2, 1); m = bpy.data.materials.new('p'); m.use_nodes = True; o.data.materials.append(m); t = m.node_tree; N = t.nodes; L = t.links.new
em = N.new('ShaderNodeEmission'); L(em.outputs[0], N['Material Output'].inputs[0]); co = N.new('ShaderNodeTexCoord')
lin = lambda h: tuple(((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92 for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)
def ramp(src, a, b, ca, cb): r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = a; e[1].position = b; e[0].color = ca; e[1].color = cb; L(src, r.inputs[0]); return r.outputs[0]
def noise(scale, det, sc_=(1, 1, 1), dist=0, off=0): mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc_; mp.inputs['Location'].default_value = (off, off, 0); L(co.outputs['Object'], mp.inputs[0]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = det; n.inputs['Distortion'].default_value = dist; L(mp.outputs[0], n.inputs['Vector']); return n.outputs[0]
def mul(a, b): x = N.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L(a, x.inputs[1]); L(b, x.inputs[2]); return x.outputs[0]
W = (1, 1, 1, 1)
c = ramp(noise(1.6, 5, dist=1.2), .35, .7, lin('f4e9cf'), lin('eee0c0'))
c = mul(c, ramp(noise(90, 4), .3, .7, lin('f7f3ea'), W)); c = mul(c, ramp(noise(60, 2, (1, 9, 1), .6, 3), .66, .72, W, lin('ede3d0'))); c = mul(c, ramp(noise(55, 2, (8, 1, 1), .6, 7), .68, .73, W, lin('eadfca')))
c = mul(c, ramp(noise(1.7, 8, dist=.3, off=9), .55, .8, W, lin('f0e4c8')))
g = N.new('ShaderNodeTexGradient'); g.gradient_type = 'SPHERICAL'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.15, 1.15, 1); L(co.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], g.inputs[0])
c = mul(c, ramp(g.outputs[0], .16, .52, lin('ead9b6'), W)); L(c, em.inputs[0])
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1.2; k = bpy.data.objects.new('c', cam); sc.collection.objects.link(k); k.location = (0, 0, 2); sc.camera = k
sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = 1500; sc.render.resolution_y = 1800; sc.render.filepath = OUT + '/paper.png'; bpy.ops.render.render(write_still=True)
