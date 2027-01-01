"""python export.py car.npz out.glb : body, glass, lights and four separate wheels; z up in, glTF y up out, front to +x"""
import sys, bpy, numpy as np
from studio import COL
z = np.load(sys.argv[1], allow_pickle=True); v, f, m, mats = z["v"], z["f"], z["m"], [str(a) for a in z["mats"]]; bpy.ops.wm.read_factory_settings(use_empty=True)
KIND = dict(paint="paint", glass="glass", lights="lights", ruby="lights_dark", clear="lights_clear", amber="lights_amber", lens="lights_clear", black="trim", chrome="chrome", tyre="trim_matt", rimdark="trim", steel="steel", wheel_steel="wheel_steel", stripe="stripe", stripe_light="stripe_light", silver="chrome", matt="trim_matt", gap="gap", plate="plate", wheel_tyre="wheel_tyre", wheel_rim="wheel_rim", wheel_rimdark="wheel_dark", wheel_disc="wheel_disc"); M = {}
def mat(a):
    k = KIND[a]
    if k not in M: q = M[k] = bpy.data.materials.new(k); q.use_nodes = True; B = q.node_tree.nodes["Principled BSDF"]; c, r, t = COL["chrome" if k == "chrome" else a.replace("wheel_", "")]; B.inputs["Base Color"].default_value = (*((.8, .8, .8) if a == "paint" else c), 1); B.inputs["Roughness"].default_value = .2 if a == "paint" else max(r, .6) if k in ("trim_matt", "wheel_tyre", "gap") else min(r, .25) if k in ("glass", "trim") or k.startswith("lights") else r; B.inputs["Metallic"].default_value = 0 if a == "paint" else t
    return M[k]
def put(name, k, c=(0, 0, 0)):
    F = f[k]; u, i = np.unique(F, return_inverse=True); q = bpy.data.meshes.new(name); ms = []; [ms.append(mat(a)) for a in mats if mat(a) not in ms]; ix = np.array([ms.index(mat(a)) for a in mats])[m[k]]; used = np.unique(ix); [q.materials.append(ms[j]) for j in used]
    q.from_pydata((v[u] - c).tolist(), [], i.reshape(-1, 3).tolist()); q.polygons.foreach_set("material_index", np.searchsorted(used, ix).astype("i4")); q.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); q.set_sharp_from_angle(angle=.6); o = bpy.data.objects.new(name, q); o.location = c; bpy.context.scene.collection.objects.link(o)
wh = np.array([a.startswith("wheel") for a in mats])[m]; gl = np.array([a == "glass" for a in mats])[m]; li = np.array([KIND[a].startswith("lights") for a in mats])[m]; put("body", ~wh & ~gl & ~li); put("glass", gl); put("lights", li); q = v[f].mean(1)
for n, x, y in (("wheel_front_left", 1, 1), ("wheel_front_right", 1, -1), ("wheel_back_left", -1, 1), ("wheel_back_right", -1, -1)): k = wh & (q[:, 0] * x > 0) & (q[:, 1] * y > 0); a = v[np.unique(f[k])]; put(n, k, ((a.min(0) + a.max(0)) / 2).tolist())
bpy.ops.export_scene.gltf(filepath=sys.argv[2], export_format="GLB", export_yup=True); print("GLB", sys.argv[2])
