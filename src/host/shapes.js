// Small helpers for building cartoon models: ink outlines, extruded shapes, and a kit that joins many
// coloured parts into one mesh (so a whole windmill, or a whole building site, costs one draw call).
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const INK = '#1e1533';       // outline colour

export function outlineMaterial(color, thickness) {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, thickness: { value: thickness } },
    vertexShader: 'uniform float thickness; void main() { vec3 p = position + normal * thickness; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 color; void main() { gl_FragColor = vec4(color, 1.0); \n#include <colorspace_fragment>\n }',
    side: THREE.BackSide,
  });
}

// the outline shell: the same shape with its corners merged, so pushing out along the normals keeps it closed
export function hullOf(geo) {
  const g = geo.clone();
  for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name);
  const m = mergeVertices(g, 1e-3);
  m.computeVertexNormals();
  g.dispose();
  return m;
}

export function extrude(pts, bevel = 0.07, depth = 1) {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 10,
  });
  geo.translate(0, 0, -(depth - 2 * bevel) / 2);
  return geo;
}

export function roundedRect(w, h, r) {
  const pts = [];
  const corners = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, Math.PI * 1.5]];
  for (const [cx, cy, a0] of corners) for (let i = 0; i <= 4; i++) { const a = a0 + (i / 4) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pts;
}

// parts of one colour each, joined into one mesh with its colours on the corners (and one outline shell)
const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
export class Kit {
  constructor() { this.parts = []; this.shells = []; }

  // at: [x, y, z]; turn: [x, y, z] in radians. ink: false for flat details that need no outline.
  add(geo, color, at = [0, 0, 0], { turn = [0, 0, 0], scale = 1, ink = true } = {}) {
    M.compose(P.set(...at), Q.setFromEuler(E.set(...turn)), Array.isArray(scale) ? S.set(...scale) : S.setScalar(scale));
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    g.applyMatrix4(M);
    const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
    if (ink) this.shells.push(hullOf(g));
    geo.dispose();
    return this;
  }

  box(w, h, d, color, at, opts) { return this.add(new THREE.BoxGeometry(w, h, d), color, at, opts); }
  tube(r0, r1, h, color, at, opts = {}) { return this.add(new THREE.CylinderGeometry(r0, r1, h, opts.sides || 14), color, at, opts); }
  ball(r, color, at, opts) { return this.add(new THREE.SphereGeometry(r, 12, 9), color, at, opts); }

  // the finished model: a group with the mesh, and its outline (`thickness` metres) if there's a material for
  // one (seen from the inside: THREE.BackSide)
  build(material, inkMaterial = null, thickness = 0.05) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(mergeGeometries(this.parts), material));
    if (inkMaterial && this.shells.length) {
      const shell = mergeGeometries(this.shells), p = shell.attributes.position, n = shell.attributes.normal;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * thickness, p.getY(i) + n.getY(i) * thickness, p.getZ(i) + n.getZ(i) * thickness);
      group.add(new THREE.Mesh(shell, inkMaterial));
    }
    for (const g of [...this.parts, ...this.shells]) g.dispose();
    return group;
  }
}
