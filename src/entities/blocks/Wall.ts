import * as THREE from 'three';
import { dressStone } from '../LunarSurface';
import RAPIER from '@dimforge/rapier3d-compat';
import { Block, BoxBlockOptions } from './Block';
import { Island } from '../Island';

export class Wall extends Block {
  constructor(island: Island, world: RAPIER.World, opts: BoxBlockOptions) {
    super(island, world, {
      // Darker, slightly bluer than the platform — recedes visually.
      color: 0x9887ab,
      roughness: 0.82,
      metalness: 0.08,
      envMapIntensity: 0.32,
      friction: 0.35,
      restitution: 0.32,
      ...opts,
    });
    dressStone(this.mesh);
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(opts.size.x * 0.992, 0.027, opts.size.z * 0.992),
      new THREE.MeshStandardMaterial({ color: 0x65576e, metalness: 0.65, roughness: 0.35 }),
    );
    cap.position.y = opts.size.y / 2 - 0.012;
    this.mesh.add(cap);
    // Recessed brass fasteners on the longest rail caps.
    const longX = opts.size.x >= opts.size.z;
    const length = longX ? opts.size.x : opts.size.z;
    const count = Math.max(2, Math.ceil(length / 1.6));
    const studs = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.037, 0.037, 0.009, 8),
      new THREE.MeshStandardMaterial({ color: 0xcbb089, metalness: 0.72, roughness: 0.3 }),
      count,
    );
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const distance = (i / (count - 1) - 0.5) * Math.max(0, length - 0.32);
      studs.setMatrixAt(
        i,
        m.makeTranslation(longX ? distance : 0, opts.size.y / 2 + 0.006, longX ? 0 : distance),
      );
    }
    this.mesh.add(studs);
  }
}
