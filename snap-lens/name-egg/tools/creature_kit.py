"""Small kit on top of Blender (pip install bpy) to sculpt and render our own soft creatures. Faces look towards -Y."""
import bpy, math, random
from mathutils import Vector as V, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

def rgb(h, a=1):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [a]
def lerp(a, b, t): return [x + (y - x) * t for x, y in zip(a, b)]
def step(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def reset(size=640, samples=64):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = size; s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.75, .82, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .55
    def area(loc, at, size, power, col):
        l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new("a", l); s.collection.objects.link(o); o.location = loc; o.rotation_euler = (V(at) - V(loc)).to_track_quat("-Z", "Y").to_euler()
    area((-3.2, -4.6, 5), (0, 0, 1), 2.6, 285, (1, .94, .86)); area((4.2, -3.2, 2), (0, 0, 1), 3.5, 110, (.86, .9, 1)); area((2.2, 3.6, 4), (0, 0, 1.2), 2, 420, (1, .93, .97)); area((-3.2, 3, 2.4), (0, 0, 1), 1.6, 170, (.8, .88, 1))
def camera(z=1.15, scale=2.9, tilt=.2, turn=0):
    c = bpy.data.cameras.new("c"); c.lens = 90; o = bpy.data.objects.new("c", c); s = bpy.context.scene; s.collection.objects.link(o); s.camera = o
    d = scale * c.lens / 36; at = V((0, 0, z)); o.location = at + V((d * math.sin(turn), -d * math.cos(turn), d * math.sin(tilt))); o.rotation_euler = (at - o.location).to_track_quat("-Z", "Y").to_euler()
def render(path): s = bpy.context.scene; s.render.filepath = path; bpy.ops.render.render(write_still=True)

def material(name, color=None, rough=.5, sss=.0, coat=0, sheen=0, metal=0, emit=0, attr=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; i = b.inputs
    if attr: a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = attr; t.links.new(a.outputs["Color"], i["Base Color"])
    elif color: i["Base Color"].default_value = rgb(color)
    i["Roughness"].default_value = rough; i["Metallic"].default_value = metal
    if sss: i["Subsurface Weight"].default_value = sss; i["Subsurface Radius"].default_value = (.35, .16, .1); i["Subsurface Scale"].default_value = .25
    if coat: i["Coat Weight"].default_value = coat; i["Coat Roughness"].default_value = .06
    if sheen: i["Sheen Weight"].default_value = sheen; i["Sheen Roughness"].default_value = .4
    if emit: i["Emission Color"].default_value = rgb(color); i["Emission Strength"].default_value = emit
    return m
def lit(m, k):
    """The colour of the skin also glows a little, so deep fur does not turn grey"""
    t = m.node_tree; b = t.nodes["Principled BSDF"]; t.links.new(t.nodes["Attribute"].outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = k; return m
def link(o): bpy.context.scene.collection.objects.link(o); return o
def active(o):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; return o
def ball(loc, r, rot=(0, 0, 0), mat=None, seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc, rotation=[math.radians(a) for a in rot]); o = bpy.context.object; o.scale = (r, r, r) if isinstance(r, (int, float)) else r
    bpy.ops.object.shade_smooth(); 
    if mat: o.data.materials.append(mat)
    return o
def tube(points, radii, mat=None, res=10):
    """A rounded tube through points, with a radius at each one"""
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = 1; c.bevel_resolution = 8; c.resolution_u = res; c.use_fill_caps = True; s = c.splines.new("BEZIER"); s.bezier_points.add(len(points) - 1)
    for p, q, r in zip(s.bezier_points, points, radii): p.co = q; p.handle_left_type = p.handle_right_type = "AUTO"; p.radius = r
    o = link(bpy.data.objects.new("t", c)); active(o); bpy.ops.object.convert(target="MESH"); o = bpy.context.object; bpy.ops.object.shade_smooth()
    caps = [ball(points[i], radii[i], seg=24) for i in (0, -1)]; bpy.ops.object.select_all(action="DESELECT")
    for q in [o] + caps: q.select_set(True)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); o = bpy.context.object
    if mat: o.data.materials.append(mat)
    return o
def melt(parts, voxel=.03, smooth=8, name="body"):
    """Joins closed shapes into one soft skin"""
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel; r.use_smooth_shade = True; s = o.modifiers.new("s", "SMOOTH"); s.factor = .5; s.iterations = smooth
    for m in ("r", "s"): bpy.ops.object.modifier_apply(modifier=m)
    o.data.materials.clear(); bpy.ops.object.shade_smooth(); return o
def paint(o, f, attr="Col"):
    """f(point, normal) -> linear colour of every vertex"""
    c = [f(v.co, v.normal) for v in o.data.vertices]; a = o.data.color_attributes.new(attr, "BYTE_COLOR", "CORNER"); o.data.color_attributes.active_color = a
    for l, d in zip(o.data.loops, a.data): d.color = c[l.vertex_index]
class Skin:
    """Finds the surface from the front, to place the face on it"""
    def __init__(s, o): s.t = BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
    def at(s, x, z, y=-6): h = s.t.ray_cast(V((x, y, z)), V((0, 1, 0))); return (h[0], h[1]) if h[0] else (V((x, 0, z)), V((0, -1, 0)))
def fur(o, length, count=9000, kids=14, thick=.0045, rough=.02, curl=0, bare=None, seed=1, glow=.09):
    """Soft fur coloured like the skin. bare(point) -> 0..1 how much of the length stays there"""
    g = o.vertex_groups.new(name="len")
    for v in o.data.vertices: g.add([v.index], bare(v.co) if bare else 1, "REPLACE")
    lit(o.data.materials[0], glow); active(o); bpy.ops.object.particle_system_add(); ps = o.particle_systems[-1]; s = ps.settings; s.type = "HAIR"; s.count = count; s.hair_length = length; s.hair_step = 4; ps.seed = seed; ps.vertex_group_length = "len"; ps.vertex_group_density = "len"
    s.child_type = "INTERPOLATED"; s.rendered_child_count = kids; s.child_length = 1; s.root_radius = thick * 100; s.tip_radius = thick * 12; s.radius_scale = .01; s.clump_factor = .35; s.roughness_1 = rough; s.roughness_endpoint = rough * 1.5; s.roughness_2 = rough
    s.normal_factor = .05; s.effector_weights.gravity = 0; s.object_align_factor[2] = -.018; s.brownian_factor = .012; s.render_step = 4; s.use_hair_bspline = True
    if curl: s.kink = "CURL"; s.kink_amplitude = curl; s.kink_frequency = 3
def eye_paint():
    m = material("eye", rough=.28, attr="Col"); i = m.node_tree.nodes["Principled BSDF"].inputs; i["Specular IOR Level"].default_value = .25; a = m.node_tree.nodes["Attribute"]; m.node_tree.links.new(a.outputs["Color"], i["Emission Color"]); i["Emission Strength"].default_value = .35; return m
BLINK = False
def eye(skin, x, z, r, iris, deep="#1B1020", look=(0, 0), closed=None, sink=.38, lit=1):
    """A big glossy eye: dark above, glowing iris below, two lights"""
    p, n = skin.at(x, z); n = (n + V((0, -.35, 0))).normalized(); q = n.to_track_quat("Z", "Y"); m = q.to_matrix().to_4x4(); c = p - n * r * sink
    up = (V((0, 0, 1)) - n * n.z).normalized(); side = up.cross(n)
    if BLINK if closed is None else closed:
        pts = [p + side * r * .85 * math.cos(a) + up * r * .5 * (math.sin(a) - .55) for a in [math.pi * k / 8 for k in range(9)]]; skinpts = [skin.at(w.x, w.z)[0] + V((0, -.03, 0)) for w in pts]
        return tube(skinpts, [.014] + [.027] * 7 + [.014], material("lash", deep, .3, coat=.6))
    o = ball((0, 0, 0), (r * .92, r * 1.06, r * .62), seg=96); bpy.ops.object.transform_apply(scale=True); a, b, d = rgb(deep), rgb(iris), rgb(iris); bright = lerp(rgb(iris), [1, 1, 1, 1], .45)
    def f(v, _):
        X, Y = v.x / r, v.y / r; k = math.hypot(X - look[0], (Y - look[1]) * .92); pupil = 1 - step(.5, .66, k); rim = step(.8, .92, k); low = step(.5, -.8, Y)
        c = lerp(lerp(a, b, .35 + .65 * low), bright, .75 * step(-.2, -.8, Y) * (1 - rim)); return lerp(lerp(c, a, pupil), a, rim)
    # local Y of the ball must point up on the face
    M = Matrix((side, up, n)).transposed().to_4x4(); M.translation = c; paint(o, f); o.matrix_world = M; o.data.materials.append(eye_paint())
    white = material("light", "#FFFFFF", emit=1.6)
    for X, Y, k in ((-.3 * lit, .4, .3), (.34 * lit, -.34, .13)): ball(c + side * r * X + up * r * Y + n * r * .62 * math.sqrt(max(.05, 1 - X * X - Y * Y)) , 1, mat=white, seg=24).matrix_world = Matrix.Translation(c + side * r * X + up * r * Y + n * r * .6 * math.sqrt(max(.05, 1 - X * X * 1.1 - Y * Y * .9))) @ M.to_3x3().to_4x4() @ Matrix.Diagonal((r * k, r * k * 1.15, r * .05, 1))
    return o
def smile(skin, z, w, mat, kind="cat", x=0, r=.017):
    """A small mouth lying on the skin"""
    f = {"cat": lambda u: -.32 * abs(math.sin(math.pi * u)), "smile": lambda u: -.42 * (1 - u * u)}[kind]; pts = [(-1 + k / 6) for k in range(13)]
    return tube([skin.at(x + u * w, z + f(u) * w)[0] + V((0, -.006, 0)) for u in pts], [r * (.55 if abs(u) == 1 else 1) for u in pts], mat, 6)
def grin(skin, z, w, tongue="#FF8FA0", x=0):
    """An open happy mouth: a dark dish with a tongue"""
    p, n = skin.at(x, z); dark = material("mouth", "#7A2036", .5); o = ball((0, 0, 0), 1, mat=dark, seg=48)
    for v in o.data.vertices:
        if v.co.z > 0: v.co.z *= .12
    M = Matrix.Translation(p + n * -.01); up = (V((0, 0, 1)) - n * n.z).normalized(); side = up.cross(n); B = Matrix((side, -n, up)).transposed().to_4x4(); o.matrix_world = M @ B @ Matrix.Diagonal((w, .035, w * .85, 1))
    t = ball((0, 0, 0), 1, mat=material("tongue", tongue, .4, coat=.4), seg=32); t.matrix_world = M @ B @ Matrix.Translation((0, -.03, -w * .5)) @ Matrix.Diagonal((w * .58, .022, w * .3, 1)); return o
def blush(p, c, col, k=.55, r=.16):
    """How much cheek colour a painted point gets: use inside paint()"""
    return k * (1 - step(.3, 1, (p - c).length / r))
