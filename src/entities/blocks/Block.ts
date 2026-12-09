import { oscillationOffset, rotationAngle } from '../../utils/math';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Animatable, Island } from '../Island';
import { BlockMotion, Surface } from '../../levels/types';

export interface BoxBlockOptions {
  position: { x: number; y: number; z: number };
  size: { x: number; y: number; z: number };
  rotationEulerXYZ?: { x: number; y: number; z: number };
  color?: number;
  emissive?: number;
  emissiveIntensity?: number;
  friction?: number;
  restitution?: number;
  roughness?: number;
  metalness?: number;
  envMapIntensity?: number;
  motion?: BlockMotion;
  surface?: Surface;
}

// Shared base for box-shaped kinematic level pieces (Platform, Wall, Ramp).
// Optionally accepts a `motion` config for local animation that runs on top
// of the global island tilt.
export class Block implements Animatable {
  readonly mesh: THREE.Mesh<RoundedBoxGeometry, THREE.MeshStandardMaterial>;
  readonly body: RAPIER.RigidBody;
  private motion?: BlockMotion;
  private basePos = new THREE.Vector3();
  private baseQuat = new THREE.Quaternion();
  private motionAxis = new THREE.Vector3();
  private animQuat = new THREE.Quaternion();

  protected constructor(island: Island, world: RAPIER.World, opts: BoxBlockOptions) {
    const bevel = Math.min(0.08, opts.size.x * 0.18, opts.size.y * 0.32, opts.size.z * 0.18);
    const geometry = new RoundedBoxGeometry(opts.size.x, opts.size.y, opts.size.z, 3, bevel);
    const material = new THREE.MeshStandardMaterial({
      color: opts.color ?? 0x6c7a89,
      roughness: opts.roughness ?? 0.85,
      metalness: opts.metalness ?? 0.05,
      envMapIntensity: opts.envMapIntensity ?? 0.6,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.position.set(opts.position.x, opts.position.y, opts.position.z);
    if (opts.rotationEulerXYZ) {
      const r = opts.rotationEulerXYZ;
      this.mesh.rotation.set(r.x, r.y, r.z);
    }
    this.basePos.copy(this.mesh.position);
    this.baseQuat.copy(this.mesh.quaternion);

    const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased();
    this.body = world.createRigidBody(bodyDesc);
    const colDesc = RAPIER.ColliderDesc
      .cuboid(opts.size.x / 2, opts.size.y / 2, opts.size.z / 2)
      .setFriction(opts.friction ?? 0.6)
      .setRestitution(opts.restitution ?? 0.1);
    this.body.userData = opts.surface ?? 'normal';
    if (opts.surface === 'ice') colDesc.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min);
    world.createCollider(colDesc, this.body);

    island.group.add(this.mesh);
    island.registerKinematic(this.mesh, this.body);

    if (opts.motion) {
      this.motion = opts.motion;
      this.motionAxis.set(opts.motion.axis[0], opts.motion.axis[1], opts.motion.axis[2]);
      if (this.motionAxis.lengthSq() === 0) this.motionAxis.set(0, 1, 0);
      this.motionAxis.normalize();
      island.registerAnimated(this);
    }
  }

  animate(time: number): void {
    if (!this.motion) return;
    const m = this.motion;
    const t = time * m.frequency * Math.PI * 2 + (m.phase ?? 0);
    if (m.kind === 'oscillate') {
      const offset = oscillationOffset(t, m.dwellFraction) * (m.amplitude ?? 1);
      this.mesh.position.set(
        this.basePos.x + this.motionAxis.x * offset,
        this.basePos.y + this.motionAxis.y * offset,
        this.basePos.z + this.motionAxis.z * offset,
      );
    } else { // 'rotate'
      this.animQuat.setFromAxisAngle(this.motionAxis, rotationAngle(t, m.dockingStops));
      this.mesh.quaternion.copy(this.baseQuat).multiply(this.animQuat);
    }
  }
}
