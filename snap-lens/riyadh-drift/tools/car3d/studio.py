"""python studio.py car.npz out.png view[,view] [w] : a studio picture of a modelled car. car.npz: v, n, f and m (material number of each face), mats (names).
Views: F and B are the two cameras of the catalogue picture (from fit.npz), or az:el:dist"""
import sys, bpy, numpy as np, os
from mathutils import Matrix, Vector
COL = dict(paint=((.010, .022, .25), .30, .6), glass=((.006, .008, .010), .03, 0), black=((.006, .006, .007), .25, 0), disc=((.30, .30, .31), .35, 1), matt=((.012, .012, .013), .55, 0), lights=((.55, .004, .010), .06, 0), lens=((.55, .57, .60), .06, .2), clear=((.34, .25, .26), .07, .4), chrome=((.75, .77, .8), .08, 1), tyre=((.010, .010, .011), .75, 0), rim=((.36, .36, .37), .28, 1), rimdark=((.02, .02, .022), .35, .3), gap=((.004, .004, .005), .6, 0), plate=((.85, .85, .83), .4, 0), amber=((.75, .20, .03), .08, 0), silver=((.50, .51, .52), .24, 1), steel=((.15, .15, .145), .42, .6), stripe=((.075, .030, .020), .35, 0), stripe_light=((.26, .15, .085), .35, 0), ruby=((.10, .002, .004), .05, 0))
TALL = dict(cruiser=.645, shas=.69)
PAINT = dict(camry=((.40, .002, .007), .36, .3), accord=((.016, .040, .075), .34, .35), cruiser=((.80, .80, .79), .25, 0), shas=((.56, .41, .225), .32, 0))
def go(src, out, views, w=1100, fit="", spp=24):
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; z = np.load(src, allow_pickle=True); COL['paint'] = PAINT.get(os.path.basename(str(z['cam']))[4:-4], COL['paint']); v, n, f, m, names = z["v"], z["n"], z["f"], z["m"], [str(a) for a in z["mats"]]
    me = bpy.data.meshes.new("car"); me.vertices.add(len(v)); me.vertices.foreach_set("co", v.astype("f4").ravel()); me.loops.add(len(f) * 3); me.loops.foreach_set("vertex_index", f.astype("i4").ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, len(f) * 3, 3, dtype="i4")); me.polygons.foreach_set("material_index", m.astype("i4")); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", np.ones(len(f), bool)); me.set_sharp_from_angle(angle=.6)
    for a in names:
        M = bpy.data.materials.new(a); M.use_nodes = True; B = M.node_tree.nodes["Principled BSDF"]; c, r, k = COL[a.replace("wheel_", "")]; B.inputs["Base Color"].default_value = (*c, 1); B.inputs["Roughness"].default_value = r; B.inputs["Metallic"].default_value = k
        if a in ("paint", "black", "lights", "lens"): B.inputs["Coat Weight"].default_value = 1; B.inputs["Coat Roughness"].default_value = .03
        me.materials.append(M)
    o = bpy.data.objects.new("car", me); S.collection.objects.link(o)
    bpy.ops.mesh.primitive_plane_add(size=400); g = bpy.context.object; M = bpy.data.materials.new("g"); M.use_nodes = True; M.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.75, .75, .76, 1); M.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .7; g.data.materials.append(M)
    W = bpy.data.worlds.new("w"); S.world = W; W.use_nodes = True; W.node_tree.nodes["Background"].inputs[0].default_value = (.80, .82, .85, 1); W.node_tree.nodes["Background"].inputs[1].default_value = .32
    for p, r, sx, sy, e in (((0, 0, 5), (0, 0, 0), 5, 2.2, 90), ((-3, 6, 3.2), (-1.05, 0, .4), 5, 1.2, 110), ((-7, 0, 3), (0, -1.1, 0), 1.2, 4, 70), ((3, -6, 3.2), (1.05, 0, .4), 5, 1.2, 110)):
        L = bpy.data.lights.new("a", "AREA"); L.shape = "RECTANGLE"; L.size = sx; L.size_y = sy; L.energy = e; q = bpy.data.objects.new("a", L); q.location = p; q.rotation_euler = r; S.collection.objects.link(q)
    S.render.engine = "CYCLES"; S.cycles.samples = spp; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.view_settings.exposure = 0; S.view_settings.view_transform = "Standard"; C = bpy.data.cameras.new("c"); c = bpy.data.objects.new("c", C); S.collection.objects.link(c); S.camera = c; C.sensor_fit = "HORIZONTAL"; C.sensor_width = 36
    for i, V in enumerate(views):
        S.render.resolution_x = w; S.render.resolution_y = int(w * .5)
        if V in "FB":
            z_ = np.load(str(z['cam'])); p = z_[V + "_cam"]; sd = float(z_[V + "_side"]); t_ = float(np.linalg.norm(p[:3])); R = np.array(Matrix.Rotation(t_, 3, Vector(p[:3] / t_))); R4 = np.eye(4); R4[:3, :3] = np.diag((1, -1, -1)) @ R; R4[:3, 3] = np.diag((1, -1, -1)) @ p[3:6]; c.matrix_world = Matrix(np.linalg.inv(R4).tolist())
            x0, y0 = z_["crop"]["BF".index(V)]; W0 = 620; H0 = W0 * TALL.get(str(z['cam']).split('cam_')[-1][:-4], .5); S.render.resolution_y = int(w * H0 / W0); C.lens = p[6] * 1000 / W0 * 36; C.shift_x = (x0 + W0 / 2 - p[7]) / W0; C.shift_y = -(y0 + H0 / 2 - p[8]) / W0
        else:
            a, e, d = map(float, V.split(":")[:3]); a, e = np.radians(a), np.radians(e); t = Vector((0, 0, .65)); q = t + Vector((np.cos(a) * np.cos(e), np.sin(a) * np.cos(e), np.sin(e))) * d; c.matrix_world = Matrix.Translation(q) @ (t - q).to_track_quat("-Z", "Y").to_matrix().to_4x4(); C.lens = 50; C.shift_x = C.shift_y = 0
        S.render.filepath = out.replace(".png", f"_{i}.png"); bpy.ops.render.render(write_still=True)
if __name__ == "__main__": go(sys.argv[1], sys.argv[2], sys.argv[3].split(","), int(sys.argv[4]) if len(sys.argv) > 4 else 1100)
