"""Blender 4.3+ background render bench. Pass a new output directory after --."""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

if not bpy.app.background:
    raise RuntimeError("Run from a fresh Blender background process")
if "--" not in sys.argv or len(sys.argv[sys.argv.index("--")+1:]) != 1:
    raise ValueError("Supply one new destination after --")
out = Path(sys.argv[-1]).resolve()
out.mkdir(parents=True, exist_ok=False)
root = Path(__file__).resolve().parent.parent / "out"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 96
scene.cycles.adaptive_threshold = .035
scene.cycles.use_denoising = False
scene.cycles.seed = 7
scene.cycles.max_bounces = 5
scene.view_settings.view_transform = "AgX"
scene.render.resolution_x = 840
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.world = bpy.data.worlds.new("Lunar studio fill")
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get("Background")
background.inputs[0].default_value = (.27, .35, .50, 1)
background.inputs[1].default_value = .30
world_nodes = scene.world.node_tree.nodes
world_links = scene.world.node_tree.links
sky = world_nodes.new("ShaderNodeBackground")
sky.inputs[0].default_value = (.012, .023, .043, 1)
rays = world_nodes.new("ShaderNodeLightPath")
mix = world_nodes.new("ShaderNodeMixShader")
world_links.new(rays.outputs["Is Camera Ray"], mix.inputs[0])
world_links.new(background.outputs[0], mix.inputs[1])
world_links.new(sky.outputs[0], mix.inputs[2])
world_links.new(mix.outputs[0], world_nodes.get("World Output").inputs["Surface"])


def import_asset(path, label):
    before = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    added = set(scene.objects) - before
    collection = bpy.data.collections.new(label)
    scene.collection.children.link(collection)
    for obj in sorted(added, key=lambda obj: obj.name):
        for old in list(obj.users_collection):
            old.objects.unlink(obj)
        collection.objects.link(obj)
    return collection


def export_asset(collection, name):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in collection.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out / (name + ".glb")), export_format="GLB",
                              use_selection=True, export_yup=True, export_extras=True)


def surface_finish(collection, rock=False):
    # Render-only shader changes. The same physical edge radius and grain apply to A and B.
    materials = {slot.material for obj in collection.objects for slot in obj.material_slots}
    for material in materials:
        if not material or not material.use_nodes:
            continue
        nodes, links = material.node_tree.nodes, material.node_tree.links
        shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
        bevel = nodes.new("ShaderNodeBevel")
        bevel.samples = 4
        bevel.inputs["Radius"].default_value = .012 if rock else .024
        links.new(bevel.outputs["Normal"], shader.inputs["Normal"])
        tex = nodes.new("ShaderNodeTexCoord")
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 5 if rock else 28
        noise.inputs["Detail"].default_value = 3
        links.new(tex.outputs["Object"], noise.inputs["Vector"])
        ramp = nodes.new("ShaderNodeMapRange")
        roughness = shader.inputs["Roughness"].default_value
        ramp.inputs["To Min"].default_value = max(.04, roughness - .10)
        ramp.inputs["To Max"].default_value = min(.99, roughness + .10)
        links.new(noise.outputs["Fac"], ramp.inputs["Value"])
        links.new(ramp.outputs[0], shader.inputs["Roughness"])
        if rock:
            bump = nodes.new("ShaderNodeBump")
            bump.inputs["Distance"].default_value = .031
            bump.inputs["Strength"].default_value = .22
            links.new(noise.outputs["Fac"], bump.inputs["Height"])
            links.new(bevel.outputs["Normal"], bump.inputs["Normal"])
            links.new(bump.outputs["Normal"], shader.inputs["Normal"])


def area(label, xyz, aim, power, color, width, height):
    light = bpy.data.lights.new(label, "AREA")
    light.shape = "RECTANGLE"
    light.energy, light.color = power, color
    light.size, light.size_y = width, height
    obj = bpy.data.objects.new(label, light)
    scene.collection.objects.link(obj)
    obj.location = xyz
    obj.rotation_euler = (Vector(aim)-obj.location).to_track_quat("-Z", "Y").to_euler()


old = import_asset(root / "command.glb", "Hero.1")
new = import_asset(root / "hero2/command.glb", "Hero.2")
terrain = import_asset(root / "hero2/terrain.glb", "Common regolith")
export_asset(new, "command-blender")
export_asset(terrain, "terrain-blender")
surface_finish(old)
surface_finish(new)
surface_finish(terrain, rock=True)

bpy.ops.mesh.primitive_plane_add(size=2000, location=(0,0,-1.75))
stage = bpy.context.object
stage.name = "Cinematic shadow receiver"
mat = bpy.data.materials.new("Far regolith")
mat.diffuse_color = (.073,.070,.080,1)
stage.data.materials.append(mat)
area("Low warm key", (-12,-9,14), (0,0,3), 8800, (1,.82,.63), 6, 4)
area("Cool sky", (10,-1,12), (0,0,3), 4900, (.53,.73,1), 11, 8)
area("Silver rim", (2,9,12), (0,0,4), 9000, (.75,.86,1), 6, 3)
camera = bpy.data.cameras.new("Portrait lens")
camera.lens = 40
camera.clip_end = 3000
obj = bpy.data.objects.new("Camera", camera)
scene.collection.objects.link(obj)
scene.camera = obj
shots = {"front": (11,-16,9), "rear": (-11,16,9)}
report = {"blender": bpy.app.version_string, "engine":"CYCLES", "device":"CPU",
          "samples":scene.cycles.samples, "resolution":[840,720], "renders":[]}
for view, location in shots.items():
    obj.location = location
    obj.rotation_euler = (Vector((0,0,3.9))-obj.location).to_track_quat("-Z","Y").to_euler()
    for version in ["hero1","hero2"]:
        old.hide_render = old.hide_viewport = version != "hero1"
        new.hide_render = new.hide_viewport = version != "hero2"
        filename = f"{version}-{view}.png"
        bpy.context.view_layer.update()
        active = old if version == "hero1" else new
        projected = [world_to_camera_view(scene,obj,mesh.matrix_world @ v.co)
                     for mesh in active.objects if mesh.type == "MESH" for v in mesh.data.vertices]
        extents = [min(p.x for p in projected), min(p.y for p in projected),
                   max(p.x for p in projected), max(p.y for p in projected)]
        if min(extents[:2]) < .035 or max(extents[2:]) > .965 or min(p.z for p in projected) <= 0:
            raise ValueError(f"Camera clips {version} {view}: {extents}")
        scene.render.filepath = str(out / filename)
        bpy.ops.render.render(write_still=True)
        report["renders"].append({"file":filename, "cameraBlenderXYZ":location, "lookAt":[0,0,3.9], "subjectNDC":extents})
        if version == "hero2" and view == "front":
            scene.render.filepath = "//review-frame.png"
            bpy.ops.wm.save_as_mainfile(filepath=str(out / "command-review.blend"),
                                        compress=True, relative_remap=False)
(out / "cycles.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf8")
