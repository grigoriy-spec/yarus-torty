# Крупный план деталей: blender -b blender/cake.blend -P blender/parts.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
bpy.data.collections['Торт'].hide_render = True; s = bpy.context.scene
for i, (n, k) in enumerate((('rose', 1), ('raspberry', 1), ('strawberry', 1), ('blueberry', 1), ('shell', 1.3), ('leaf', .25))):
    o = bpy.data.objects.new('п' + n, bpy.data.objects[n].data); s.collection.objects.link(o); o.matrix_world = C @ xf(-.95 + i * .37, -.862, 0, s=k) @ C.inverted()
bpy.data.objects['Камера'].location = C @ Vector((0, .3, 2.6)); bpy.data.objects['Камера'].rotation_euler = (C @ Vector((0, -.8, 0)) - C @ Vector((0, .3, 2.6))).to_track_quat('-Z', 'Y').to_euler(); s.camera.data.lens = 38
s.render.resolution_x, s.render.resolution_y = 1400, 600; render(HERE + '/out/parts.png')
