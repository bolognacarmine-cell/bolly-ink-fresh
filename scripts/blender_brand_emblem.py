"""Genera l'emblema 3D di Bolly Ink (goccia d'inchiostro su medaglione in ottone).

Uso (headless):
  blender -b --factory-startup -P scripts/blender_brand_emblem.py -- <output.png> [size]

Richiede Blender 5.x. Render Cycles CPU con sfondo trasparente.
"""
import bpy
import bmesh
import math
import sys
from mathutils import Vector

argv = sys.argv
argv = argv[argv.index("--") + 1:] if "--" in argv else []
OUT = argv[0] if argv else "/tmp/opencode/brand-emblem.png"
SIZE = int(argv[1]) if len(argv) > 1 else 640


def srgb(hex_color):
    """Converte un colore sRGB (#rrggbb) in tupla lineare RGBA per Blender."""
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))

    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (lin(r), lin(g), lin(b), 1.0)


def material(name, color, metallic=0.0, roughness=0.4, coat=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = srgb(color) if isinstance(color, str) else color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.05
    return mat


def add_cylinder(name, radius, depth, z, mat, verts=128, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=(0, 0, z))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 5
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(35)
    return obj


def add_torus(name, major, minor, z, mat):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major, minor_radius=minor, major_segments=160, minor_segments=24,
        location=(0, 0, z),
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj


def make_drop(name, mat):
    """Goccia d'inchiostro: profilo 2D ruotato attorno all'asse Z."""
    profile = [
        (0.000, 0.000), (0.110, 0.010), (0.220, 0.055), (0.300, 0.140),
        (0.335, 0.250), (0.325, 0.360), (0.280, 0.480), (0.205, 0.610),
        (0.120, 0.740), (0.045, 0.860), (0.000, 0.940),
    ]
    steps = 96
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r <= 1e-6:
            rings.append([bm.verts.new((0.0, 0.0, z))])
        else:
            ring = []
            for i in range(steps):
                a = 2 * math.pi * i / steps
                ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
            rings.append(ring)
    # collega gli anelli
    for k in range(len(rings) - 1):
        a_ring, b_ring = rings[k], rings[k + 1]
        if len(a_ring) == 1 and len(b_ring) == 1:
            continue
        if len(a_ring) == 1:
            for i in range(steps):
                bm.faces.new((a_ring[0], b_ring[i], b_ring[(i + 1) % steps]))
        elif len(b_ring) == 1:
            for i in range(steps):
                bm.faces.new((a_ring[i], a_ring[(i + 1) % steps], b_ring[0]))
        else:
            for i in range(steps):
                j = (i + 1) % steps
                bm.faces.new((a_ring[i], a_ring[j], b_ring[j], b_ring[i]))
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    subsurf = obj.modifiers.new("Subdivision", "SUBSURF")
    subsurf.levels = 2
    subsurf.render_levels = 2
    return obj


# --- Pulizia scena ---
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# --- Materiali ---
brass = material("Ottone", "#c9a35c", metallic=1.0, roughness=0.22)
brass_dark = material("Ottone scuro", "#8a6a35", metallic=1.0, roughness=0.38)
onyx = material("Inchiostro", "#0c0b0a", metallic=0.15, roughness=0.12, coat=1.0)
cream = material("Avorio", "#efe6d4", metallic=0.0, roughness=0.32, coat=0.35)

# --- Medaglione ---
add_cylinder("Medaglione", 1.00, 0.18, 0.0, brass, bevel=0.035)
add_cylinder("Fondo", 0.84, 0.06, 0.085, cream, bevel=0.02)
add_torus("Bordo_esterno", 0.925, 0.024, 0.105, brass)
add_torus("Bordo_interno", 0.795, 0.010, 0.120, brass)

# --- Goccia ---
drop = make_drop("Goccia", onyx)
# La goccia è modellata lungo Z: la ruotiamo nel piano XY (faccia verso la camera)
DROP_SCALE = 1.50
drop.scale = (DROP_SCALE, DROP_SCALE, DROP_SCALE)
drop.rotation_euler = (math.radians(-90), 0, 0)
drop.location = (0.0, -0.94 * DROP_SCALE / 2, 0.125)

# --- Luce ---
def area_light(name, loc, energy, size, color=(1, 1, 1), target=(0, 0, 0.2)):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    direction = Vector(target) - Vector(loc)
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return obj


area_light("Key", (-2.6, 2.8, 4.0), 420, 3.0, (1.0, 0.86, 0.68))
area_light("Fill", (3.2, -1.8, 2.6), 180, 3.0, (0.72, 0.82, 1.0))
area_light("Rim", (0.6, 3.6, 1.6), 300, 2.0, (1.0, 0.92, 0.8))

world = bpy.data.worlds.new("World")
bpy.context.scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.02, 0.02, 0.025, 1)
bg.inputs["Strength"].default_value = 0.6

# --- Camera ortografica ---
cam_data = bpy.data.cameras.new("Camera")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 2.45
cam = bpy.data.objects.new("Camera", cam_data)
bpy.context.collection.objects.link(cam)
cam.location = (0, 0, 6)
cam.rotation_euler = (0, 0, 0)
bpy.context.scene.camera = cam

# --- Render ---
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = SIZE
scene.render.resolution_y = SIZE
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = OUT
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass

bpy.ops.render.render(write_still=True)
print("EMBLEM_RENDERED", OUT)
