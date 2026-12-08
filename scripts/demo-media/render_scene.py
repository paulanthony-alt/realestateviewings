"""
Estate Studio — demonstration imagery generator.

Builds a single fictional, synthetic residence ("The Mesa House") procedurally
in Blender and renders it from several camera positions. The output is used
ONLY as clearly-labelled demonstration material on the website. It is not
photography of a real property and must never be presented as client work.

Usage:
  blender -b --python scripts/demo-media/render_scene.py -- <shot> <out.png> [samples] [width] [height]

Shots: ext_golden, ext_twilight, pool, living, kitchen, bedroom, dining
"""

import bpy
import bmesh
import math
import random
import sys
from mathutils import Vector, noise

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SHOT = argv[0] if len(argv) > 0 else "ext_golden"
OUT = argv[1] if len(argv) > 1 else "/tmp/out.png"
SAMPLES = int(argv[2]) if len(argv) > 2 else 96
WIDTH = int(argv[3]) if len(argv) > 3 else 1920
HEIGHT = int(argv[4]) if len(argv) > 4 else 1080

random.seed(7)
TWILIGHT = SHOT in ("ext_twilight", "dining")

# ---------------------------------------------------------------- reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.02
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 3
scene.cycles.transmission_bounces = 4
scene.cycles.caustics_reflective = False
scene.cycles.caustics_refractive = False
scene.cycles.blur_glossy = 1.0
try:
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception as exc:  # pragma: no cover - depends on build
    print("denoiser unavailable", exc)
scene.render.resolution_x = WIDTH
scene.render.resolution_y = HEIGHT
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_depth = "8"
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    scene.view_settings.view_transform = "Filmic"
    scene.view_settings.look = "Medium High Contrast"


# ---------------------------------------------------------------- helpers
def principled(name, color, rough=0.6, metallic=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in b.inputs:
        b.inputs["Specular IOR Level"].default_value = spec
    return m


def textured(name, color_a, color_b, scale, rough=0.7, bump=0.15, stretch=(1, 1, 1), detail=6.0):
    """Principled material with noise-driven colour variation and bump."""
    m = principled(name, color_a, rough)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = detail
    nz.inputs["Roughness"].default_value = 0.6
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*color_a, 1)
    ramp.color_ramp.elements[1].position = 0.7
    ramp.color_ramp.elements[1].color = (*color_b, 1)
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def wood(name, base, dark, scale=3.0):
    m = principled(name, base, 0.45)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.4, 30, 0.4)
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.inputs["Scale"].default_value = scale
    wv.inputs["Distortion"].default_value = 1.2
    wv.inputs["Detail"].default_value = 2
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*dark, 1)
    ramp.color_ramp.elements[1].color = (*base, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], wv.inputs["Vector"])
    nt.links.new(wv.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def emission(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = strength
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


def glass(name, tint=(0.92, 0.95, 0.95), rough=0.0):
    """Architectural glass that lets shadow rays through (fast, bright interiors)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    g = nt.nodes.new("ShaderNodeBsdfGlass")
    g.inputs["Color"].default_value = (*tint, 1)
    g.inputs["Roughness"].default_value = rough
    g.inputs["IOR"].default_value = 1.45
    t = nt.nodes.new("ShaderNodeBsdfTransparent")
    lp = nt.nodes.new("ShaderNodeLightPath")
    mx = nt.nodes.new("ShaderNodeMixShader")
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(lp.outputs["Is Shadow Ray"], mx.inputs[0])
    nt.links.new(g.outputs[0], mx.inputs[1])
    nt.links.new(t.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], o.inputs[0])
    return m


def box(name, loc, size, mat, bevel=0.01, segments=2):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        bv = o.modifiers.new("bevel", "BEVEL")
        bv.width = bevel
        bv.segments = segments
        bv.limit_method = "ANGLE"
    o.data.materials.append(mat)
    return o


def cyl(name, loc, r, depth, mat, verts=48, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def soft(o, levels=2):
    s = o.modifiers.new("sub", "SUBSURF")
    s.levels = levels
    s.render_levels = levels
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth()
    return o


# ---------------------------------------------------------------- materials
M = {
    "concrete": textured("concrete", (0.50, 0.47, 0.43), (0.60, 0.57, 0.52), 9, 0.82, 0.08, (1, 1, 6)),
    "plaster": textured("plaster", (0.80, 0.77, 0.72), (0.84, 0.81, 0.76), 14, 0.9, 0.03),
    "floor": textured("floor", (0.56, 0.53, 0.49), (0.64, 0.61, 0.56), 3, 0.32, 0.02),
    "stone": textured("stone", (0.42, 0.36, 0.29), (0.58, 0.50, 0.41), 5, 0.85, 0.35, (1, 1, 2.5)),
    "deck": textured("deck", (0.48, 0.44, 0.39), (0.54, 0.50, 0.44), 2.5, 0.7, 0.05),
    "oak": wood("oak", (0.50, 0.34, 0.20), (0.36, 0.23, 0.13)),
    "walnut": wood("walnut", (0.26, 0.16, 0.10), (0.17, 0.10, 0.06), 2.0),
    "metal": principled("metal", (0.025, 0.024, 0.023), 0.35, 0.9),
    "bronze": principled("bronze", (0.45, 0.30, 0.17), 0.3, 1.0),
    "fabric": textured("fabric", (0.70, 0.66, 0.60), (0.76, 0.72, 0.66), 60, 0.95, 0.05),
    "fabric_dark": textured("fabric_dark", (0.20, 0.19, 0.17), (0.25, 0.23, 0.21), 60, 0.95, 0.05),
    "linen": textured("linen", (0.86, 0.84, 0.80), (0.90, 0.88, 0.84), 80, 0.95, 0.04),
    "rug": textured("rug", (0.55, 0.50, 0.43), (0.62, 0.57, 0.49), 40, 1.0, 0.2),
    "marble": textured("marble", (0.82, 0.80, 0.77), (0.70, 0.68, 0.66), 2.2, 0.18, 0.01, (1, 3, 1)),
    "ceramic": principled("ceramic", (0.62, 0.55, 0.47), 0.4),
    "black": principled("black", (0.02, 0.02, 0.02), 0.5),
    "glass": glass("glass"),
    "leaf": textured("leaf", (0.11, 0.14, 0.07), (0.20, 0.22, 0.12), 25, 0.75, 0.4),
}

warm = (1.0, 0.72, 0.45)
M["lamp"] = emission("lamp", warm, 22 if TWILIGHT else 8)
M["cove"] = emission("cove", warm, 9 if TWILIGHT else 2.5)

# water
water = bpy.data.materials.new("water")
water.use_nodes = True
wn = water.node_tree
wn.nodes.clear()
wg = wn.nodes.new("ShaderNodeBsdfGlass")
wg.inputs["Color"].default_value = (0.55, 0.80, 0.82, 1)
wg.inputs["IOR"].default_value = 1.33
wg.inputs["Roughness"].default_value = 0.02
wnz = wn.nodes.new("ShaderNodeTexNoise")
wnz.inputs["Scale"].default_value = 3.0
wbp = wn.nodes.new("ShaderNodeBump")
wbp.inputs["Strength"].default_value = 0.05
wo = wn.nodes.new("ShaderNodeOutputMaterial")
wn.links.new(wnz.outputs["Fac"], wbp.inputs["Height"])
wn.links.new(wbp.outputs["Normal"], wg.inputs["Normal"])
wn.links.new(wg.outputs[0], wo.inputs[0])
M["water"] = water
M["pool"] = textured("pool_lining", (0.62, 0.66, 0.64), (0.70, 0.73, 0.70), 6, 0.5, 0.02)
M["poollight"] = emission("poollight", (0.55, 0.85, 0.95), 6 if TWILIGHT else 0)

# terrain with distance haze
terrain_mat = textured("terrain", (0.30, 0.20, 0.13), (0.42, 0.29, 0.19), 0.08, 0.95, 0.4, detail=10)
tn = terrain_mat.node_tree
tb = tn.nodes["Principled BSDF"]
# fine sand texture: modulates colour and adds small-scale bump near the camera
_fine_tc = tn.nodes.new("ShaderNodeTexCoord")
_fine = tn.nodes.new("ShaderNodeTexNoise")
_fine.inputs["Scale"].default_value = 1.6
_fine.inputs["Detail"].default_value = 8
_fine_mul = tn.nodes.new("ShaderNodeMixRGB")
_fine_mul.blend_type = "MULTIPLY"
_fine_mul.inputs["Fac"].default_value = 0.45
_fine_bump = tn.nodes.new("ShaderNodeBump")
_fine_bump.inputs["Strength"].default_value = 0.35
_ramp_out = tb.inputs["Base Color"].links[0].from_socket
tn.links.new(_fine_tc.outputs["Object"], _fine.inputs["Vector"])
tn.links.new(_ramp_out, _fine_mul.inputs["Color1"])
tn.links.new(_fine.outputs["Color"], _fine_mul.inputs["Color2"])
tn.links.new(_fine_mul.outputs["Color"], tb.inputs["Base Color"])
tn.links.new(_fine.outputs["Fac"], _fine_bump.inputs["Height"])
tn.links.new(_fine_bump.outputs["Normal"], tb.inputs["Normal"])
tout = tn.nodes["Material Output"]
cam_data = tn.nodes.new("ShaderNodeCameraData")
mth = tn.nodes.new("ShaderNodeMath")
mth.operation = "DIVIDE"
mth.inputs[1].default_value = 4200.0
clp = tn.nodes.new("ShaderNodeClamp")
haze = tn.nodes.new("ShaderNodeEmission")
haze.inputs["Color"].default_value = ((0.45, 0.55, 0.75, 1) if TWILIGHT else (0.95, 0.72, 0.55, 1))
haze.inputs["Strength"].default_value = 0.25 if TWILIGHT else 0.55
mix = tn.nodes.new("ShaderNodeMixShader")
tn.links.new(cam_data.outputs["View Distance"], mth.inputs[0])
tn.links.new(mth.outputs[0], clp.inputs["Value"])
tn.links.new(clp.outputs[0], mix.inputs[0])
tn.links.new(tb.outputs[0], mix.inputs[1])
tn.links.new(haze.outputs[0], mix.inputs[2])
tn.links.new(mix.outputs[0], tout.inputs["Surface"])

# ---------------------------------------------------------------- terrain
def build_terrain():
    size, res = 5000.0, 260
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=res, y_segments=res, size=size / 2)
    for v in bm.verts:
        x, y = v.co.x, v.co.y
        d = math.hypot(x, y * 1.0)
        ramp = max(0.0, min(1.0, (d - 140) / 900))
        # ridges sit behind the house (+Y); the sun side (-Y) stays open desert
        ramp *= max(0.0, min(1.0, (y + 150) / 450))
        n = noise.fractal(Vector((x / 900, y / 900, 0.3)), 0.6, 2.1, 7)
        ridge = 1 - abs(noise.noise(Vector((x / 1500, y / 1500, 1.7))))
        h = ramp * (90 + 260 * ridge * ridge) * (0.55 + 0.6 * n)
        # keep the foreground gentle
        near = max(0.0, min(1.0, (d - 30) / 120))
        h += near * 0.3 * noise.noise(Vector((x / 20, y / 20, 0.1)))
        v.co.z = h - 0.32
    me = bpy.data.meshes.new("terrain")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("terrain", me)
    scene.collection.objects.link(o)
    o.data.materials.append(terrain_mat)
    for p in o.data.polygons:
        p.use_smooth = True


build_terrain()

# scatter desert shrubs and rocks
for i in range(420):
    ang = random.uniform(0, math.tau)
    dist = random.uniform(15, 40) if i < 160 else random.uniform(16, 140)
    x, y = math.cos(ang) * dist, math.sin(ang) * dist
    if -14 < x < 14 and -12 < y < 7:
        continue
    near_ring = i < 160
    if near_ring:
        r = random.uniform(0.08, 0.3)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, y, -0.32))
        o = bpy.context.active_object
        o.scale = (random.uniform(0.8, 1.6), random.uniform(0.8, 1.3), random.uniform(0.35, 0.6))
        o.rotation_euler.z = random.uniform(0, math.tau)
        o.data.materials.append(M["stone"])
        continue
    if random.random() < 0.7:
        r = random.uniform(0.25, 0.8)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r, location=(x, y, r * 0.35 - 0.3))
        o = bpy.context.active_object
        o.scale = (1, 1, random.uniform(0.55, 0.8))
        d = o.modifiers.new("d", "DISPLACE")
        tex = bpy.data.textures.new(f"shrub{i}", "VORONOI")
        tex.noise_scale = 0.18
        d.texture = tex
        d.strength = 0.25
        o.data.materials.append(M["leaf"])
        bpy.ops.object.shade_smooth()
    else:
        r = random.uniform(0.2, 0.9)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, y, -0.3))
        o = bpy.context.active_object
        o.scale = (random.uniform(0.8, 1.6), random.uniform(0.8, 1.3), random.uniform(0.4, 0.7))
        o.rotation_euler.z = random.uniform(0, math.tau)
        o.data.materials.append(M["stone"])

# ---------------------------------------------------------------- architecture
# Platform and terrace
box("platform", (0, -3.0, -0.16), (26, 17, 0.32), M["deck"], 0.02)
# Interior floor finish
box("floor", (0, 0, 0.005), (17.6, 7.6, 0.01), M["floor"], 0)
# Pool: cut lining + water
box("pool_lining", (0, -8.0, -0.32), (13, 3.4, 0.02), M["pool"], 0)
box("pool_wall_n", (0, -6.32, -0.17), (13, 0.04, 0.32), M["pool"], 0)
box("pool_wall_s", (0, -9.68, -0.17), (13, 0.04, 0.32), M["pool"], 0)
box("pool_wall_w", (-6.48, -8.0, -0.17), (0.04, 3.4, 0.32), M["pool"], 0)
box("pool_wall_e", (6.48, -8.0, -0.17), (0.04, 3.4, 0.32), M["pool"], 0)
# punch the pool through the platform by placing the water above, and hide platform
plat = bpy.data.objects["platform"]
cutter = box("cutter", (0, -8.0, -0.1), (13, 3.4, 1.0), M["deck"], 0)
bool_mod = plat.modifiers.new("pool", "BOOLEAN")
bool_mod.object = cutter
bool_mod.operation = "DIFFERENCE"
cutter.hide_render = True
cutter.hide_viewport = True
box("water", (0, -8.0, -0.07), (12.96, 3.36, 0.02), M["water"], 0)
box("poollight", (0, -6.36, -0.25), (10, 0.02, 0.06), M["poollight"], 0)

# Walls
box("wall_back", (0, 3.85, 1.6), (18.3, 0.3, 3.2), M["concrete"])
box("wall_w", (-9.0, 0, 1.6), (0.3, 8.0, 3.2), M["concrete"])
box("wall_e", (9.0, 0, 1.6), (0.3, 8.0, 3.2), M["concrete"])
box("plaster_back", (0, 3.69, 1.6), (17.6, 0.02, 3.2), M["plaster"], 0)
box("partition", (5.0, 1.2, 1.6), (0.2, 5.0, 3.2), M["plaster"], 0.005)
box("ceiling", (0, 0, 3.22), (18, 8, 0.04), M["plaster"], 0)
# Roof slab with deep front overhang
box("roof", (0.3, -0.6, 3.42), (20.4, 10.6, 0.38), M["concrete"], 0.02)
box("roof_fascia_light", (0.3, -5.88, 3.22), (20.2, 0.02, 0.02), M["cove"], 0)
# Stone feature wall extending into the landscape
box("stone_wall", (-13.2, 0.6, 1.15), (8.5, 0.55, 2.3), M["stone"], 0.03)

# Glass facade + mullions
box("glass_front", (0, -3.95, 1.6), (17.6, 0.03, 3.2), M["glass"], 0)
for x in range(-9, 10, 3):
    box(f"mull{x}", (x * 0.97, -3.95, 1.6), (0.07, 0.1, 3.2), M["metal"], 0.005)
box("mull_top", (0, -3.95, 3.17), (17.8, 0.1, 0.07), M["metal"], 0)
box("mull_bottom", (0, -3.95, 0.03), (17.8, 0.1, 0.06), M["metal"], 0)
# Clerestory in back wall (kitchen)
box("clerestory", (-6.5, 3.85, 2.75), (4.0, 0.34, 0.5), M["glass"], 0)

# Ceiling coves (warm linear light)
for x in (-6.5, 0.0, 7.0):
    box(f"cove{x}", (x, 3.55, 3.18), (3.5, 0.08, 0.02), M["cove"], 0)

# ---------------------------------------------------------------- furniture
def sofa(cx, cy, w=3.2, d=1.0, rot=0.0, mat=None):
    mat = mat or M["fabric"]
    parts = []
    parts.append(box("sofa_base", (cx, cy, 0.22), (w, d, 0.3), mat, 0.04, 3))
    parts.append(box("sofa_back", (cx, cy + d / 2 - 0.12, 0.55), (w, 0.24, 0.5), mat, 0.06, 3))
    for i in range(3):
        seg = w / 3
        c = box("cushion", (cx - w / 2 + seg * (i + 0.5), cy - 0.06, 0.43), (seg - 0.03, d - 0.28, 0.16), mat, 0.06, 4)
        parts.append(c)
    parts.append(box("leg", (cx, cy, 0.04), (w - 0.2, d - 0.2, 0.08), M["metal"], 0.0))
    if rot:
        for p in parts:
            p.rotation_euler.z = rot
            r = Vector((p.location.x - cx, p.location.y - cy, 0))
            r.rotate(p.rotation_euler)
            p.location.x, p.location.y = cx + r.x, cy + r.y
    return parts


# Living area (x -3.5 .. 4.5)
sofa(0.6, 1.9, 3.4, 1.05)
sofa(-2.6, -0.2, 2.2, 0.95, rot=-math.pi / 2, mat=M["fabric_dark"])
box("rug", (0.6, 0.2, 0.012), (4.8, 3.4, 0.02), M["rug"], 0.0)
box("coffee", (0.6, 0.15, 0.32), (1.6, 0.85, 0.06), M["walnut"], 0.01)
box("coffee_base", (0.6, 0.15, 0.15), (1.2, 0.5, 0.3), M["walnut"], 0.01)
cyl("bowl", (0.3, 0.1, 0.39), 0.17, 0.08, M["ceramic"])
box("books", (0.95, 0.25, 0.38), (0.32, 0.24, 0.06), M["linen"], 0.004)
cyl("side_table", (2.75, 1.95, 0.25), 0.24, 0.5, M["bronze"])
# floor lamp
cyl("lamp_stem", (-2.0, 2.6, 0.75), 0.015, 1.5, M["metal"], 16)
cyl("lamp_shade", (-2.0, 2.6, 1.55), 0.22, 0.32, M["lamp"])
cyl("lamp_base", (-2.0, 2.6, 0.01), 0.16, 0.02, M["metal"])
# sculptural vase with branches
cyl("vase", (4.4, 3.3, 0.4), 0.2, 0.8, M["ceramic"])
for i in range(7):
    a = random.uniform(-0.5, 0.5)
    b = random.uniform(-0.5, 0.5)
    cyl(f"branch{i}", (4.4 + b * 0.3, 3.3 + a * 0.3, 1.25), 0.008, 1.0, M["walnut"], 8, rot=(a * 0.6, b * 0.6, 0))
# art piece on back wall
art = box("art", (0.6, 3.66, 1.75), (1.6, 0.03, 1.1), M["walnut"], 0.002)
artm = textured("art", (0.73, 0.52, 0.36), (0.30, 0.22, 0.17), 1.2, 0.9, 0.0, (1, 0.2, 1), detail=2)
box("art_canvas", (0.6, 3.645, 1.75), (1.5, 0.01, 1.0), artm, 0)

# Kitchen (x -8.8 .. -4)
box("k_cabinets", (-6.5, 3.35, 1.2), (4.4, 0.62, 2.4), M["oak"], 0.005)
for i in range(6):
    box(f"k_gap{i}", (-8.7 + 0.73 * (i + 0.5) + 0.36, 3.03, 1.2), (0.008, 0.02, 2.36), M["black"], 0)
box("k_counter_back", (-6.5, 3.2, 0.92), (4.42, 0.66, 0.04), M["marble"], 0.004)
box("k_island", (-6.4, 0.9, 0.45), (3.4, 1.0, 0.9), M["walnut"], 0.006)
box("k_island_top", (-6.4, 0.9, 0.92), (3.6, 1.1, 0.05), M["marble"], 0.006)
for i, x in enumerate((-7.4, -6.4, -5.4)):
    cyl(f"pend_cord{i}", (x, 0.9, 2.6), 0.004, 1.2, M["black"], 8)
    cyl(f"pend{i}", (x, 0.9, 1.95), 0.11, 0.2, M["bronze"])
    cyl(f"pend_light{i}", (x, 0.9, 1.845), 0.09, 0.012, M["lamp"])
for i, x in enumerate((-7.3, -6.4, -5.5)):
    cyl(f"stool{i}", (x, 0.05, 0.62), 0.19, 0.05, M["walnut"])
    cyl(f"stool_leg{i}", (x, 0.05, 0.31), 0.02, 0.62, M["metal"], 12)
cyl("k_bowl", (-6.0, 1.0, 1.0), 0.18, 0.1, M["ceramic"])

# Dining (x -4.2 .. -2.4 near glass)
box("dining", (-4.6, -2.1, 0.74), (2.2, 1.0, 0.05), M["oak"], 0.006)
box("dining_leg1", (-5.5, -2.1, 0.36), (0.08, 0.8, 0.72), M["oak"], 0.004)
box("dining_leg2", (-3.7, -2.1, 0.36), (0.08, 0.8, 0.72), M["oak"], 0.004)
for i, x in enumerate((-5.2, -4.0)):
    for side in (-1, 1):
        y = -2.1 + side * 0.72
        box(f"chair_seat{i}{side}", (x, y, 0.45), (0.46, 0.46, 0.05), M["oak"], 0.01)
        box(f"chair_back{i}{side}", (x, y + side * 0.22, 0.75), (0.46, 0.04, 0.55), M["oak"], 0.01)
        for lx in (-0.19, 0.19):
            for ly in (-0.19, 0.19):
                cyl(f"chair_leg{i}{side}{lx}{ly}", (x + lx, y + ly, 0.22), 0.012, 0.44, M["metal"], 12)
cyl("din_pend", (-4.6, -2.1, 1.75), 0.35, 0.05, M["lamp"])
cyl("din_cord", (-4.6, -2.1, 2.5), 0.004, 1.4, M["black"], 8)

# Bedroom (x 5.1 .. 8.85)
box("bed_base", (7.0, 1.6, 0.18), (1.9, 2.15, 0.36), M["walnut"], 0.01)
bed = box("mattress", (7.0, 1.55, 0.45), (1.8, 2.0, 0.22), M["linen"], 0.06, 4)
duvet = box("duvet", (7.0, 1.2, 0.58), (1.86, 1.45, 0.08), M["fabric"], 0.04, 4)
for x in (6.55, 7.45):
    p = box("pillow", (x, 2.35, 0.64), (0.7, 0.4, 0.16), M["linen"], 0.07, 5)
box("headboard", (7.0, 3.62, 1.2), (3.6, 0.08, 2.4), M["oak"], 0.004)
for x in (5.6, 8.4):
    box("nightstand", (x, 3.2, 0.25), (0.5, 0.42, 0.5), M["walnut"], 0.01)
    cyl("night_lamp", (x, 3.2, 0.68), 0.12, 0.34, M["lamp"])
box("bench", (7.0, -0.1, 0.22), (1.5, 0.4, 0.44), M["fabric_dark"], 0.03, 3)

# ---------------------------------------------------------------- lighting
world = bpy.data.worlds.new("world")
scene.world = world
world.use_nodes = True
wnt = world.node_tree
bg = wnt.nodes["Background"]
sky = wnt.nodes.new("ShaderNodeTexSky")
sky.sky_type = "MULTIPLE_SCATTERING" if "MULTIPLE_SCATTERING" in [i.identifier for i in sky.bl_rna.properties["sky_type"].enum_items] else "NISHITA"
sky.sun_disc = False
sky.air_density = 1.0
sky.aerosol_density = 2.5 if not TWILIGHT else 1.0
sky.ozone_density = 1.0

sun_az_deg = 235.0
sun_el_deg = -2.5 if TWILIGHT else 8.0
sky.sun_elevation = math.radians(sun_el_deg)
sky.sun_rotation = math.radians(sun_az_deg)
wnt.links.new(sky.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 3.0 if TWILIGHT else 0.17

if not TWILIGHT:
    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = 4.6
    sun_data.color = (1.0, 0.60, 0.34)
    sun_data.angle = math.radians(0.8)
    sun = bpy.data.objects.new("sun", sun_data)
    scene.collection.objects.link(sun)
    # Sun direction from azimuth/elevation (Blender sky: rotation measured from +Y toward -X)
    # direction *towards* the sun: low, from the front-left of the facade
    direction = Vector((-0.62, -0.78, math.tan(math.radians(sun_el_deg)))).normalized()
    sun.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()

# soft interior fill so interiors don't fall to black
for x in (-6.5, 0.6, 7.0):
    a = bpy.data.lights.new(f"area{x}", "AREA")
    a.shape = "RECTANGLE"
    a.size = 3.0
    a.size_y = 2.0
    a.energy = 260 if TWILIGHT else 90
    a.color = warm
    ao = bpy.data.objects.new(f"area{x}", a)
    ao.location = (x, 0.5, 3.1)
    ao.visible_camera = False  # fill light only; never seen as a fixture
    ao.visible_glossy = False
    scene.collection.objects.link(ao)

# ---------------------------------------------------------------- cameras
SHOTS = {
    # name: (location, target, lens, exposure)
    "ext_golden": ((-12.5, -19.5, 1.25), (1.5, -2.2, 2.1), 26, -0.3),
    "ext_twilight": ((13.5, -23.0, 1.45), (-1.5, -1.0, 1.7), 30, 0.4),
    "pool": ((-7.8, -10.6, 0.55), (5.0, -5.0, 1.2), 22, -0.5),
    "living": ((4.3, 2.6, 1.35), (-3.0, -2.6, 1.05), 18, 0.6),
    "kitchen": ((-2.6, -0.5, 1.5), (-7.6, 2.2, 0.95), 22, 0.6),
    "bedroom": ((5.6, -3.3, 1.3), (7.6, 2.4, 0.75), 20, 0.0),
    "dining": ((-1.2, -6.6, 1.45), (-5.0, -1.0, 1.1), 26, 0.3),
}
loc, target, lens, exposure = SHOTS[SHOT]
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = lens
cam_data.sensor_width = 36
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
cam.location = loc
cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
scene.camera = cam
scene.view_settings.exposure = exposure

scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("RENDERED", SHOT, OUT)
