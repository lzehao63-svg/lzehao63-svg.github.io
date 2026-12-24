import * as T from 'three';

// Split triangles that span the labial fissure on the scan. Both rims use
// the same edge intersections, with a recessed strip joining them inside.
export function rigLips(g) {
  const pos = g.attributes.position,
    coords = g.attributes.uv,
    color = g.attributes.scanColor;
  const n = pos.count,
    original = g.index.array;
  const p = Array.from(pos.array),
    uv = Array.from(coords.array),
    c = Array.from(color.array);
  const mask = [],
    tri = [],
    edgeCache = new Map();
  const curve = [
    950, 948, 947, 947, 946, 944, 943, 943, 942, 943, 944, 944, 943, 942, 941, 941, 942, 943, 944, 945, 945,
    946, 946, 946,
  ];
  const seam = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = Math.min(22, Math.max(0, (coords.getX(i) * 1101 - 450) / 10)),
      j = Math.floor(u);
    seam[i] = coords.getY(i) * 1428 - T.MathUtils.lerp(curve[j], curve[j + 1], u - j);
    mask.push(seam[i] >= 0 ? 1 : 0, 0);
  }
  function cut(a, b) {
    if (a > b) [a, b] = [b, a];
    const key = a * n + b;
    if (edgeCache.has(key)) return edgeCache.get(key);
    const t = seam[a] / (seam[a] - seam[b]);
    const start = p.length / 3;
    for (const [level, inside] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [0.22, 1],
      [0.68, 1],
      [1, 1],
    ]) {
      for (let k = 0; k < 3; k++)
        p.push(
          T.MathUtils.lerp(pos.array[3 * a + k], pos.array[3 * b + k], t) -
            (k === 1 && inside ? 0.00001 * level : 0),
        );
      for (let k = 0; k < 2; k++)
        uv.push(Math.round(T.MathUtils.lerp(coords.array[2 * a + k], coords.array[2 * b + k], t)));
      for (let k = 0; k < 4; k++)
        c.push(Math.round(T.MathUtils.lerp(color.array[4 * a + k], color.array[4 * b + k], t)));
      mask.push(level, inside);
    }
    edgeCache.set(key, start);
    return start;
  }
  for (let k = 0; k < original.length; k += 3) {
    const a = original[k],
      b = original[k + 1],
      c = original[k + 2];
    if (
      pos.getZ(a) > -0.064 ||
      Math.abs(pos.getX(a)) > 0.038 ||
      Math.min(seam[a], seam[b], seam[c]) >= 0 ||
      Math.max(seam[a], seam[b], seam[c]) < 0
    ) {
      tri.push(a, b, c);
      continue;
    }
    const ring = [a, b, c],
      halves = [[], []],
      crossings = [];
    for (let i = 0; i < 3; i++) {
      const j = ring[i],
        l = ring[(i + 1) % 3],
        lower = Number(seam[j] >= 0);
      halves[lower].push(j);
      if (lower !== Number(seam[l] >= 0)) {
        const pair = cut(j, l);
        halves[0].push(pair);
        halves[1].push(pair + 1);
        crossings.push(pair);
      }
    }
    for (const ids of halves) {
      for (let i = 2; i < ids.length; i++) tri.push(ids[0], ids[i - 1], ids[i]);
    }
    let [u, v] = crossings;
    if (uv[u * 2] > uv[v * 2]) [u, v] = [v, u];
    for (let s = 2; s < 5; s++) tri.push(u + s, u + s + 1, v + s, v + s, u + s + 1, v + s + 1);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Uint16BufferAttribute(uv, 2, true));
  g.setAttribute('scanColor', new T.Uint8BufferAttribute(c, 4, true));
  g.setAttribute('lipRig', new T.Float32BufferAttribute(mask, 2));
  g.setIndex(tri);
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  return g;
}
