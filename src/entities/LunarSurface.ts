import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type Size = { x: number; y: number; z: number };
let stone: THREE.Texture | undefined;
let basalt: THREE.Texture | undefined;
function repeatTexture(url: string): THREE.Texture {
  const map = new THREE.TextureLoader().load(url);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Mesh-local planar mapping keeps the lunar tiles at the same scale across the campaign.
export function dressStone(mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>): void {
  stone ??= repeatTexture('/art/lunar-stone.webp');
  const pos = mesh.geometry.attributes.position,
    normal = mesh.geometry.attributes.normal;
  const uv = mesh.geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const isTop = Math.abs(normal.getY(i)) > 0.6;
    uv.setXY(i, (Math.abs(normal.getX(i)) > 0.6 ? z : x) / 3.2, (isTop ? z : y) / 3.2);
  }
  mesh.material.map = stone;
  mesh.material.bumpMap = stone;
  mesh.material.bumpScale = 0.018;
}

export function addFoundation(mesh: THREE.Object3D, size: Size): void {
  const base = new THREE.Mesh(
    new RoundedBoxGeometry(size.x * 0.995, 0.19, size.z * 0.995, 1, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x322c3d, metalness: 0.64, roughness: 0.34 }),
  );
  base.position.y = -size.y / 2 - 0.065;
  mesh.add(base);
  const seam = new THREE.Mesh(
    new RoundedBoxGeometry(size.x, 0.025, size.z, 1, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xba91e1, emissive: 0x9f59db, emissiveIntensity: 1.1 }),
  );
  seam.position.y = -0.016;
  base.add(seam);

  // Three fractured rings descend from the slab perimeter to form a single crag.
  const ring: THREE.Vector3[][] = [[], [], []];
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const seed = Math.abs(mesh.position.x * 33 + mesh.position.z * 17 + size.x * 11 + size.z);
  const noise = (n: number) => THREE.MathUtils.euclideanModulo(Math.sin(n * 127.1 + seed) * 43758.5, 1);
  for (let s = 0; s < 4; s++) {
    const a = corners[s],
      b = corners[(s + 1) % 4];
    const segments = Math.max(2, Math.ceil((s % 2 ? size.z : size.x) / 0.64));
    for (let j = 0; j < segments; j++) {
      const x = THREE.MathUtils.lerp(a[0], b[0], j / segments) * size.x * 0.49;
      const z = THREE.MathUtils.lerp(a[1], b[1], j / segments) * size.z * 0.49;
      const i = ring[0].length;
      const depth = Math.min(size.x, size.z, 3.6) * 0.52;
      ring[0].push(new THREE.Vector3(x, -0.12, z));
      ring[1].push(
        new THREE.Vector3(
          x * (0.93 + noise(i) * 0.08),
          -0.27 - depth * noise(i + 19) * 0.5,
          z * (0.93 + noise(i + 4) * 0.08),
        ),
      );
      ring[2].push(
        new THREE.Vector3(
          x * (0.62 + noise(i + 5) * 0.27),
          -0.35 - depth * (0.58 + noise(i + 9) * 0.5),
          z * (0.65 + noise(i + 3) * 0.25),
        ),
      );
    }
  }
  const vertices: number[] = [],
    colors: number[] = [],
    uvs: number[] = [];
  const palette = [0xcabece, 0xbdb1c5, 0xc6b9d9, 0x968da6, 0xcdb7d6, 0xb8b1c3].map((c) => new THREE.Color(c));
  function face(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
    vertices.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    for (const p of [a, b, c]) uvs.push((Math.abs(n.x) > Math.abs(n.z) ? p.z : p.x) / 1.45, p.y / 1.45);
    const color = palette[Math.floor(noise(vertices.length) * palette.length)];
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  const center = new THREE.Vector3(0, -0.48 - Math.min(size.x, size.z, 3.6) * 0.54, 0);
  for (let i = 0; i < ring[0].length; i++) {
    const j = (i + 1) % ring[0].length;
    for (let k = 0; k < 2; k++) {
      face(ring[k][i], ring[k][j], ring[k + 1][i]);
      face(ring[k][j], ring[k + 1][j], ring[k + 1][i]);
    }
    face(ring[2][i], ring[2][j], center);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  basalt ??= repeatTexture('/art/basalt.webp');
  const rock = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: basalt,
      bumpMap: basalt,
      bumpScale: 0.065,
      roughness: 0.85,
      metalness: 0.08,
    }),
  );
  rock.receiveShadow = true;
  base.add(rock);
}

// Inlaid rings show the starting point and make drift visible on a level floor.
export function addStartInlay(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  heading: number,
): void {
  const group = new THREE.Group();
  group.position.set(x, y + 0.003, z);
  group.rotation.y = heading;
  const brass = new THREE.MeshStandardMaterial({ color: 0x755a45, metalness: 0.58, roughness: 0.58 });
  for (const [inner, outer, start, length] of [
    [0.44, 0.455, 0, Math.PI * 2],
    [0.48, 0.51, 0.24, 2.6],
    [0.48, 0.51, 3.38, 2.6],
  ]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 56, 1, start, length), brass);
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
  }
  for (const distance of [0.67, 0.94]) {
    const shape = new THREE.Shape();
    shape.moveTo(-0.09, -0.11);
    shape.lineTo(0.06, 0);
    shape.lineTo(-0.09, 0.11);
    shape.lineTo(-0.025, 0.11);
    shape.lineTo(0.12, 0);
    shape.lineTo(-0.025, -0.11);
    shape.closePath();
    const arrow = new THREE.Mesh(new THREE.ShapeGeometry(shape), brass);
    arrow.rotation.x = -Math.PI / 2;
    arrow.position.x = distance;
    group.add(arrow);
  }
  parent.add(group);
}
