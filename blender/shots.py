# Рендеры здания: blender -b blender/shop.blend -P blender/shots.py -- out|open|in
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
m = sys.argv[-1]; s = bpy.context.scene; c = s.camera
def cam(p, t, f): c.location = C @ Vector(p); c.rotation_euler = ((C @ Vector(t)) - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = f
if m in ('open', 'in'):
    if m == 'open': bpy.data.collections['Фасад и крыша'].hide_render = bpy.data.collections['Дверь'].hide_render = True; cam((-4.6, 7.6, 11.5), (0, 1.5, 0), 50)
    else: cam((1.75, 1.65, 1.15), (-.9, 1.12, -1.3), 20)
if m == 'back': cam((7, 5, -12), (0, 2.3, 0), 48)
s.cycles.samples = 40; s.render.resolution_percentage = 72; render(HERE + '/out/shop_' + m + '.png')
