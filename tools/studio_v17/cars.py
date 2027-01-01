"""Studio v17 - takes the maker's badges off the bundled sports car (ferrari.glb) and puts our own emblem on.
Call debrand() right after the import, before the car is moved, then badge() with the parent the car hangs on."""
import bmesh, math
import world as W

# boxes around every badge, in the model's own space (front = +Y): |x| range, y range, z range
BADGES = {"chrome": [((0, .05), (2.18, 2.3), (.23, .35)), ((0, .06), (-2.3, -2.15), (.78, .91)), ((.90, .97), (-1.0, -.84), (.35, .39)), ((0, .03), (2.04, 2.13), (.56, .62)), ((.86, .97), (.74, .86), (.68, .80))],
          "yellow_trim": [((0, .03), (2.04, 2.13), (.56, .62)), ((.86, .97), (.74, .86), (.68, .80))]}
PLAIN = ("centre", "steering_centre", "yellow_trim")          # round caps that only carry a badge colour


def debrand(objs, plain):
    """Delete badge geometry and give the caps a plain material. Returns how many vertices each part lost."""
    n = {}
    for o in objs:
        k = o.name.split(".")[0]
        if o.type != "MESH": continue
        if k in BADGES:
            bm = bmesh.new(); bm.from_mesh(o.data); M = o.matrix_world
            hit = [v for v in bm.verts for p in (M @ v.co,) if any(a[0] <= abs(p.x) <= a[1] and b[0] <= p.y <= b[1] and c[0] <= p.z <= c[1] for a, b, c in BADGES[k])]
            n[k] = len(hit); bmesh.ops.delete(bm, geom=hit, context="VERTS"); bm.to_mesh(o.data); bm.free(); o.data.update()
        if k in PLAIN:
            for i in range(len(o.data.materials)): o.data.materials[i] = plain
    return n


def badge(parent, disc, bolt):
    """Our emblem: a lightning bolt on a round badge, on the nose, the bonnet, the tail and both wings."""
    B = [(.10, .95), (-.55, -.12), (-.08, -.12), (-.22, -.95), (.55, .22), (.06, .22)]
    h = math.pi / 2; P = [((0, 2.212, .292), (h, 0, math.pi), .060), ((0, 2.092, .604), (.42, 0, math.pi), .040), ((0, -2.205, .845), (h, 0, 0), .060), ((.925, .800, .740), (h - .18, 0, h), .054), ((-.930, .800, .740), (h - .18, 0, -h), .054)]
    for loc, rot, r in P:
        e = W.empty("badge", loc, parent); e.rotation_euler = rot; W.cyl("disc", r, .014, (0, 0, 0), disc, parent=e, n=32); W.cyl("ring", r * 1.12, .010, (0, 0, -.003), bolt, parent=e, n=32)
        W.mesh("bolt", [(x * r * .80, y * r * .80, .010) for x, y in B], [(0, 1, 2, 5), (2, 3, 4, 5)], bolt, e)
