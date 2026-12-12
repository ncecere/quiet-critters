import bpy as b, math as m, os
from mathutils import Vector

s = b.context.scene
s.render.engine = "CYCLES"
s.cycles.samples = 7
s.render.film_transparent = True
s.render.resolution_x = s.render.resolution_y = 400
s.render.resolution_percentage = 100
s.view_settings.view_transform = "Khronos PBR Neutral"
s.world.use_nodes = True
s.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.82, 0.86, 1, 1)
s.world.node_tree.nodes.get("Background").inputs[1].default_value = 0.65
b.ops.object.select_all(action="SELECT")
b.ops.object.delete()


def aim(o):
    o.rotation_euler = (
        (Vector((0, 0, 1.35)) - o.location).to_track_quat("-Z", "Y").to_euler()
    )


b.ops.object.camera_add(location=(0, -12, 4))
s.camera = b.context.object
s.camera.data.type = "ORTHO"
s.camera.data.ortho_scale = 3.8
aim(s.camera)
for p, w in [((-4, -5, 7), 580), ((2, 3, 5), 780)]:
    b.ops.object.light_add(type="AREA", location=p)
    o = b.context.object
    o.data.energy = w
    o.data.shape = "DISK"
    o.data.size = 4
    aim(o)
W = "fff6dc"
K = "241529"
P = "ff7973"
G = "81ce36"
D = "159766"
O = "ff9223"
R = "df2442"
B = "ac5529"
T = "ffcc80"
A = "203654"


def mat(c):
    if c in b.data.materials:
        return b.data.materials[c]
    a = b.data.materials.new(c)
    a.diffuse_color = [(x / 255) ** 2.2 for x in bytes.fromhex(c)] + [1]
    a.roughness = 0.25 if c == K else 0.55
    a.use_nodes = True
    bs = a.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = a.diffuse_color
    bs.inputs["Roughness"].default_value = a.roughness
    if c != K:
        nodes = a.node_tree.nodes
        link = a.node_tree.links.new
        tex = nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = 68
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.36
        bump.inputs["Distance"].default_value = 0.018
        link(tex.outputs[0], bump.inputs["Height"])
        link(bump.outputs[0], bs.inputs["Normal"])
        bs.inputs["Sheen Weight"].default_value = 0.18
    return a


def ball(x, y, z, r, c, rot=0):
    b.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, location=(x, y, z))
    o = b.context.object
    o.scale = (r, r, r) if isinstance(r, (float, int)) else r
    o.rotation_euler.y = rot
    o.data.materials.append(mat(c))
    b.ops.object.shade_smooth()
    return o


def line(points, r, c):
    d = b.data.curves.new("line", "CURVE")
    d.dimensions = "3D"
    d.bevel_depth = r
    d.bevel_resolution = 4
    l = d.splines.new("POLY")
    l.points.add(len(points) - 1)
    for p, q in zip(l.points, points):
        p.co = (*q, 1)
    o = b.data.objects.new("line", d)
    s.collection.objects.link(o)
    d.materials.append(mat(c))
    for p in (points[0], points[-1]):
        ball(*p, r, c)


def smile(y, z):
    line(
        [
            (i * 0.025, y + 0.025 * (i / 8) ** 2, z + 0.09 * (i / 8) ** 2)
            for i in range(-8, 9)
        ],
        0.025,
        K,
    )


import json
from mathutils import Matrix


def eye(x, y, z):
    eyes.append(ball(x, y, z, (0.16, 0.101, 0.197), K))
    eyes.append(ball(x - 0.044, y - 0.097, z + 0.069, 0.049, "ffffff"))
    eyes.append(ball(x + 0.054, y - 0.096, z - 0.035, 0.022, "c4e9ff"))


def pair(x, y, z, r, c, rot=0):
    return [ball(i * x, y, z, r, c, rot * i) for i in [-1, 1]]


def dots(x, y, z, c):
    for i in range(5):
        a = i * 1.257
        ball(
            x + 0.124 * m.cos(a),
            y - 0.02,
            z + 0.124 * m.sin(a),
            (0.099, 0.055, 0.099),
            c,
        )
    ball(x, y - 0.06, z, 0.081, Y)


Y = "ffc62c"
U = "32cfdb"
L = "9160df"
H = "603326"
os.makedirs(".renders", exist_ok=True)
rows = [(r.strip() + "|").split("|")[:4] for r in open("art/cast.txt")]
json.dump([r[0] for r in rows], open("cast.json", "w"))
for n, (name, k, c, hat) in enumerate(rows):
    if str(n) not in os.getenv("ONLY", " ".join(map(str, range(len(rows))))).split():
        continue
    for ob in list(s.objects):
        if ob.type in ("MESH", "CURVE"):
            b.data.objects.remove(ob, do_unlink=True)
    t = n // 19
    eyes = []
    arms = []
    accent = [Y, R, U, L][t]
    if k in ["star", "planet", "fish", "ray", "crab", "octo", "jelly"]:
        if k == "star":
            for j in range(5):
                a = j * 1.257
                ball(
                    0.822 * m.sin(a),
                    0,
                    1.49 + 0.822 * m.cos(a),
                    (0.46, 0.42, 0.77),
                    c,
                    a,
                )
        if k == "planet":
            if hat == "ring":
                b.ops.mesh.primitive_torus_add(
                    major_radius=1.32,
                    minor_radius=0.121,
                    location=(0, 0.06, 1.37),
                    rotation=(0, 0.29, 0),
                )
                b.context.object.data.materials.append(mat(Y))
                b.ops.object.shade_smooth()
            else:
                pair(0.73, -0.26, 1.22, (0.43, 0.39, 0.36), G)
                ball(-0.41, -0.37, 2.28, (0.52, 0.27, 0.31), D)
        if k in ["jelly", "octo"]:
            for j in range(8):
                x = (j - 3.5) * 0.29
                line(
                    [
                        (x * 0.74, 0, 1.46),
                        (x, -0.18, 0.77),
                        (x * 1.19, -0.4, 0.55 + 0.18 * m.cos(j)),
                        (x * 1.31, -0.44, 0.66 + 0.19 * m.cos(j)),
                    ],
                    0.159 if k == "octo" else 0.092,
                    c if j % 2 else "ee8bea",
                )
            if k == "jelly":
                ball(0, 0, 1.38, (1.24, 0.77, 0.25), c)
        if k == "crab":
            for j in range(3):
                pair(0.92, 0, 0.69 + j * 0.215, (0.55, 0.17, 0.14), c, -0.37)
            for i in [-1, 1]:
                for j in [-1, 1]:
                    ball(i * 1.26 + j * 0.14, 0, 1.73, (0.18, 0.29, 0.39), c, j * 0.48)
        if k in ["fish", "ray"]:
            pair(1.02, 0.05, 1.23, (0.67, 0.26, 0.29), Y if hat == "mask" else c, 0.46)
            if k == "fish":
                ball(0, 0, 2.4, (0.25, 0.32, 0.44), c, -0.33)
                if hat == "stripe":
                    pair(0.746, -0.03, 1.71, (0.3, 0.54, 0.66), W, 0.14)
                if hat == "spike":
                    for j in range(12):
                        a = j * 0.524
                        ball(
                            1.04 * m.sin(a),
                            0,
                            1.74 + 0.92 * m.cos(a),
                            (0.096, 0.13, 0.22),
                            O,
                            a,
                        )
    else:
        suit = hat == "suit" or k in ["elf", "santa", "bot"]
        cloth = (
            W
            if hat == "suit"
            else (
                R
                if k == "santa" or hat == "guard"
                else L
                if hat == "fairy"
                else D
                if k == "elf"
                else c
            )
        )
        if k == "turtle":
            ball(0, 0.34, 1.01, (1.206, 0.67, 0.82), D)
        if k == "bug" or hat == "fairy":
            pair(0.84, 0.34, 1.39, (0.48, 0.18, 0.79), "abf4ff", 0.56)
            pair(0.83, 0.34, 0.9, (0.47, 0.17, 0.42), "84dbff")
        if hat == "tail":
            ball(-0.92, 0.44, 1.33, (0.5, 0.34, 0.88), c, -0.43)
        ball(0, 0, 0.971, (0.77, 0.64, 0.754), cloth)
        if not suit and k not in ["cookie", "snow"]:
            ball(
                0,
                -0.42,
                0.941,
                (0.546, 0.272, 0.542),
                W if k not in ["turtle", "gator", "frog"] else "ffe888",
            )
        if hat == "stripe" or k == "cookie" or suit or k == "snow":
            for j in range(3):
                ball(
                    0,
                    -0.632,
                    0.729 + 0.2 * j,
                    0.085,
                    [accent, D if k == "cookie" else A, accent][j],
                )
        if name == "Ladybug":
            for j in range(3):
                pair(0.644, -0.38, 0.779 + j * 0.24, (0.122, 0.108, 0.129), K)
        if name == "Bumblebee":
            for j in range(2):
                ball(0, -0.454, 0.773 + j * 0.298, (0.583, 0.265, 0.095), A)
        if hat == "suit":
            ball(0.38, -0.61, 1.12, (0.16, 0.061, 0.12), U)
        before_feet = set(s.objects)
        foot = O if k in ["bird", "penguin", "owl", "frog"] else cloth
        pair(0.445, -0.48, 0.52, (0.321, 0.385, 0.209), foot)
        for i in [-1, 1]:
            arms.append(
                ball(i * 0.771, -0.134, 1.017, (0.238, 0.25, 0.464), cloth, -i * 0.576)
            )
            if k in ["cat", "bear", "bunny", "dog", "mouse", "fox", "lion"]:
                ball(i * 0.445, -0.838, 0.535, (0.131, 0.049, 0.09), P)
                for j in [-1, 0, 1]:
                    ball(i * 0.445 + j * 0.097, -0.792, 0.64 - 0.027 * abs(j), 0.046, P)
        feet = list(set(s.objects) - before_feet - set(arms))
        if k in ["deer", "snow", "santa"] or hat in ["scarf", "beanie", "suit"]:
            scarf = U if hat == "suit" else D if k in ["deer", "santa"] else R
            ball(0, -0.08, 1.29, (0.844, 0.66, 0.177), scarf)
            if hat != "suit":
                ball(0.39, -0.61, 0.961, (0.153, 0.12, 0.411), scarf, -0.22)
                ball(0.45, -0.62, 0.797, (0.164, 0.126, 0.066), W, -0.22)
    start = set(s.objects)
    if name == "Meteor dragon":
        pair(0.86, 0.134, 2.409, (0.127, 0.166, 0.494), O, 0.545)
        pair(1.021, 0.29, 1.33, (0.39, 0.189, 0.58), L, 0.682)
    if k == "lion":
        for j in range(13):
            a = j * 0.483
            ball(0.914 * m.sin(a), 0.18, 1.8 + 0.844 * m.cos(a), 0.353, "c45421")
    ball(0, 0, 1.79, (1.048, 0.786, 0.865), c)
    if k in ["bot", "penguin", "owl"] or hat == "mask":
        if k == "bot":
            ball(0, -0.301, 1.821, (0.96, 0.544, 0.652), A)
        else:
            pair(0.374, -0.461, 1.846, (0.52, 0.313, 0.559), A if hat == "mask" else W)
    if k in ["bug", "alien", "bot"]:
        for i in [-1, 1]:
            line([(i * 0.42, 0, 2.32), (i * 0.64, 0, 2.79)], 0.048, A)
            ball(i * 0.64, 0, 2.79, 0.147, accent)
        if k == "bot":
            pair(1, 0, 1.811, (0.164, 0.28, 0.335), U)
    if k in ["dog", "bunny", "cat", "fox", "bear", "mouse", "deer", "elf", "lion"]:
        if k in ["bear", "mouse", "lion"]:
            r = 0.454 if k == "mouse" else 0.314
            pair(0.775, 0.056, 2.358, r, c)
            pair(0.775, -r * 0.642, 2.36, r * 0.61, P)
        elif k == "dog":
            pair(0.895, -0.03, 1.896, (0.317, 0.28, 0.607), H, -0.35)
        else:
            x = 0.456 if k == "bunny" else 0.803
            a = 0.193 if k == "bunny" else 1.14 if k in ["elf", "deer"] else 0.49
            z = 2.56 if k == "bunny" else 2.17 if a > 1 else 2.362
            r = 0.61 if k == "bunny" else 0.49
            pair(x, 0, z, (0.265, 0.213, r), c, a)
            pair(x, -0.134, z, (0.149, 0.117, r * 0.756), P, a)
        if k == "deer" and hat != "horn":
            for i in [-1, 1]:
                line(
                    [(i * 0.543, 0, 2.31), (i * 0.707, 0, 2.82), (i * 0.6, 0, 3.065)],
                    0.107,
                    H,
                )
                line([(i * 0.707, 0, 2.789), (i * 0.951, 0, 2.91)], 0.09, H)
    if k in ["frog", "gator", "crab"]:
        pair(0.48, -0.26, 2.28, 0.402, c)
        pair(0.48, -0.562, 2.284, 0.268, W)
        for i in [-1, 1]:
            eye(i * 0.48, -0.785, 2.29)
    elif k == "bot":
        pair(0.399, -0.8, 1.94, (0.119, 0.083, 0.183), U)
    else:
        for i in [-1, 1]:
            eye(i * 0.414, -0.752, 1.951)
    pair(0.641, -0.632, 1.724, (0.144, 0.054, 0.077), P)
    if k in ["bird", "owl", "penguin"]:
        ball(
            0,
            -0.78,
            1.683,
            (0.451 if name == "Duckling" or n == 17 else 0.235, 0.441, 0.149),
            O if n != 8 else K,
        )
    elif k == "gator":
        ball(0, -0.665, 1.698, (1, 0.57, 0.425), c)
        pair(0.32, -1.154, 1.882, 0.059, D)
        pair(0.48, -1.052, 1.485, (0.074, 0.068, 0.15), W)
        smile(-1.244, 1.673)
    elif k in ["bear", "cat", "fox", "dog", "seal", "deer", "mouse", "bunny", "lion"]:
        pair(0.138, -0.718, 1.681, (0.247, 0.188, 0.207), W)
        ball(
            0,
            -0.903,
            1.804,
            (0.139, 0.095, 0.099),
            P if k in ["cat", "bunny", "mouse"] else K,
        )
        smile(-0.894, 1.624)
        if hat == "tusk":
            pair(0.268, -0.86, 1.445, (0.09, 0.12, 0.247), W)
        if k in ["cat", "seal", "mouse"]:
            for i in [-1, 1]:
                for j in [-1, 1]:
                    line(
                        [
                            (i * 0.49, -0.749, 1.68),
                            (i * 0.831, -0.679, 1.687 + j * 0.092),
                        ],
                        0.014,
                        H,
                    )
    else:
        smile(-0.864 if k == "bot" else -0.791, 1.674)
        if k == "snow":
            ball(0, -0.823, 1.829, (0.127, 0.299, 0.111), O)
    if k == "turtle":
        for j in range(3):
            pair(0.896, -0.024, 0.822 + j * 0.238, (0.222, 0.246, 0.124), "277553")
    if k == "elf" and hat in ["fairy", "crown"]:
        for j in range(9):
            a = j * 0.552 - 0.639
            ball(
                0.937 * m.cos(a),
                -0.119,
                1.767 + 0.79 * m.sin(a),
                0.276,
                L if hat == "fairy" else "14afa5",
            )
    if name == "Flamingo":
        ball(0, -0.912, 1.733, (0.188, 0.306, 0.144), "ffba96")
    if k == "cookie":
        line(
            [
                (j * 0.067, -0.651 + 0.0025 * j * j, 2.306 + 0.046 * m.sin(j))
                for j in range(-10, 11)
            ],
            0.041,
            W,
        )
    if k == "santa":
        for j in range(-4, 5):
            ball(j * 0.17, -0.535, 1.271 + 0.024 * j * j, 0.227, W)
        pair(0.174, -0.799, 1.678, (0.263, 0.11, 0.084), W, 0.32)
    if hat == "beanie":
        ball(0, 0, 2.447, (0.932, 0.75, 0.531), R if k != "elf" else D)
        for j in range(22):
            a = j * 0.286
            ball(0.876 * m.cos(a), 0.673 * m.sin(a), 2.323, 0.166, W)
        ball(0.21, 0, 2.985, 0.202, W)
    if k == "snow":
        for j in [-1, 1]:
            ball(j * 0.531, -0.551, 1.621, 0.039, H)
    if name == "Manatee":
        ball(0, -0.734, 1.742, (0.492, 0.218, 0.261), "bcced0")
        pair(0.146, -0.927, 1.808, (0.061, 0.041, 0.041), A)
        smile(-0.954, 1.668)
    if hat == "guard":
        ball(0, 0, 2.58, (0.85, 0.671, 0.55), A)
        ball(0, -0.053, 2.384, (0.929, 0.748, 0.124), Y)
        dots(0, -0.67, 2.715, R)
    if hat == "fin":
        ball(0, 0.08, 2.557, (0.185, 0.407, 0.449), c, 0.474)
        pair(0.737, -0.449, 2.106, (0.142, 0.112, 0.192), W, 0.73)
    if hat == "horn":
        for j in range(5):
            ball(
                0,
                -0.12 + j * 0.059,
                2.49 + j * 0.145,
                0.221 - j * 0.036,
                Y if hat == "horn" else c,
            )
    if k == "owl":
        pair(0.664, 0, 2.38, (0.219, 0.232, 0.393), c, 0.623)
        for j in range(3):
            ball(
                0.173 * (j - 1),
                -0.676,
                0.979 + 0.062 * abs(j - 1),
                (0.097, 0.056, 0.131),
                T,
            )
    if name == "Reef shark":
        pair(0.652, -0.566, 1.528, (0.033, 0.081, 0.093), A, 0.28)
    if hat == "tuft":
        pair(0.107, 0, 2.567, (0.112, 0.125, 0.271), c, 0.551)
    if hat in ["spots", "stripe", "spike"] or k in ["frog", "cat", "gator", "turtle"]:
        for j in [-1, 0, 1]:
            ball(
                j * 0.197,
                -0.592,
                2.328 - 0.06 * abs(j),
                (0.071, 0.06, 0.098),
                W if k != "cat" else B,
            )
    if hat in ["bow", "holly", "fairy", "honey"]:
        dots(-0.684, -0.431, 2.429, R if hat == "holly" else Y)
    if hat == "crown":
        ball(0, 0, 2.609, (0.489, 0.379, 0.175), Y)
        for j in [-1, 0, 1]:
            ball(j * 0.29, 0, 2.750, (0.139, 0.164, 0.237), Y, j * 0.268)
            ball(j * 0.353, 0, 2.96, 0.076, R)
        ball(0, -0.365, 2.634, 0.1, U)
    head = [
        (o, o.location.copy(), o.rotation_euler.copy())
        for o in s.objects
        if o not in start
    ]
    pivot = Vector((0, 0, 1.42))
    # Film the same character from an angle for swimming, flying and walking.
    legs = [(o, o.location.copy()) for o in feet] if arms else []
    for frame, w in enumerate([0, 0.33, 0.68, 1, 0.79, 0, 0, 0, 0]):
        if os.getenv("REUSE_FRONT") and n >= 38 and frame < 6:
            continue
        s.camera.location = (-8, -9, 4) if frame >= 6 else (0, -12, 4)
        aim(s.camera)
        for ob, pos, rot in head:
            M = Matrix.Rotation(0.155 * w, 3, "Y") @ Matrix.Rotation(-0.159 * w, 3, "Z")
            ob.location = pivot + M @ (pos - pivot)
            ob.rotation_euler = (M @ rot.to_matrix()).to_euler()
        if arms:
            a = arms[-1]
            angle = 0.576 + w * 2.13
            a.rotation_euler.y = -angle
            a.location = (
                0.614 + 0.321 * m.sin(angle),
                -0.134 - w * 0.321,
                1.283 - 0.321 * m.cos(angle),
            )
        if frame >= 6:
            phase = frame - 7
            for ob, pos in legs:
                stride = phase if pos.x > 0 else -phase
                ob.location = pos + Vector((0, 0.19 * stride, 0.126 * max(0, stride)))
            for side, ob in zip([-1, 1], arms):
                if k in ["bird", "owl", "bug"] or hat == "fairy":
                    angle = 1.52 + 0.79 * phase
                    ob.rotation_euler.y = -side * angle
                    ob.location = (
                        side * (0.61 + 0.37 * m.sin(angle)),
                        0,
                        1.26 - 0.37 * m.cos(angle),
                    )
                else:
                    ob.rotation_euler.x = -0.63 * phase * side
                    ob.location.y = -0.18 - phase * side * 0.216
            if k in ["ray", "fish"]:
                for ob in start:
                    if (
                        abs(ob.location.x) > 1
                        and ob.type == "MESH"
                        and ob.scale.x > 0.5
                    ):
                        ob.rotation_euler.y = (1 if ob.location.x > 0 else -1) * (
                            0.16 + 0.51 * phase
                        )
        if frame == 5:
            for j, o in enumerate(eyes):
                if j % 3:
                    o.hide_render = True
                else:
                    o.scale.z = 0.036
        s.render.filepath = os.path.abspath(".renders/%s-%s.png" % (n, frame))
        b.ops.render.render(write_still=True)
        if frame == 5:
            for j, ob in enumerate(eyes):
                ob.hide_render = False
                if j % 3 == 0:
                    ob.scale.z = 0.197
