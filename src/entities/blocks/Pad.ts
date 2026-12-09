import { oscillationOffset, rotationAngle } from '../../utils/math';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Animatable, Island } from '../Island';
import { BlockMotion } from '../../levels/types';

export interface PadOptions {
  position: { x: number; y: number; z: number };
  size: { x: number; y: number; z: number };
  rotationEulerXYZ?: { x: number; y: number; z: number };
  jumpStrength?: number;
  motion?: BlockMotion;
}

// Bounce pad. Solid kinematic surface — the marble physically lands on it,
// then a collision-event handler in Game applies an upward impulse based on
// `jumpStrength`. Visually a bright amber tile.
export class Pad implements Animatable {
  readonly mesh: THREE.Mesh;
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  readonly jumpStrength: number;
  private mat: THREE.MeshStandardMaterial;

  private motion?: BlockMotion;
  private clock = 0;
  private lastPulse = -Infinity;
  private baseQuat = new THREE.Quaternion();
  private turn = new THREE.Quaternion();
  private basePos = new THREE.Vector3();
  private motionAxis = new THREE.Vector3();

  constructor(island: Island, world: RAPIER.World, opts: PadOptions) {
    this.jumpStrength = opts.jumpStrength ?? 9;

    const bevel = Math.min(0.08, opts.size.x * 0.18, opts.size.y * 0.32, opts.size.z * 0.18);
    const geom = new RoundedBoxGeometry(opts.size.x, opts.size.y, opts.size.z, 3, bevel);
    this.mat = new THREE.MeshStandardMaterial({
      color: 0xd9a258,
      emissive: 0xff7a20,
      emissiveIntensity: 0.22,
      roughness: 0.84,
      metalness: 0.02,
      envMapIntensity: 0.14,
    });
    this.mesh = new THREE.Mesh(geom, this.mat);
    this.mesh.position.set(opts.position.x, opts.position.y, opts.position.z);
    if (opts.rotationEulerXYZ) {
      const r = opts.rotationEulerXYZ;
      this.mesh.rotation.set(r.x, r.y, r.z);
    }
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.basePos.copy(this.mesh.position);
    this.baseQuat.copy(this.mesh.quaternion);

    const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased();
    this.body = world.createRigidBody(bodyDesc);
    const colDesc = RAPIER.ColliderDesc
      .cuboid(opts.size.x / 2, opts.size.y / 2, opts.size.z / 2)
      .setFriction(0.3)
      .setRestitution(0.0)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    this.collider = world.createCollider(colDesc, this.body);

    island.group.add(this.mesh);
    island.registerKinematic(this.mesh, this.body);

    if (opts.motion) {
      this.motion = opts.motion;
      this.motionAxis.set(opts.motion.axis[0], opts.motion.axis[1], opts.motion.axis[2]);
      if (this.motionAxis.lengthSq() === 0) this.motionAxis.set(0, 1, 0);
      this.motionAxis.normalize();
    }
    // Always register so the emissive flash can decay each frame.
    island.registerAnimated(this);
  }

  // Brief flash to confirm the launch fired (subtle, decays quickly).
  pulse(): void {
    this.lastPulse = this.clock;
  }

  animate(time: number): void {
    this.clock = time;
    if (this.motion?.kind === 'rotate') {
      const phase = time * this.motion.frequency * Math.PI * 2 + (this.motion.phase ?? 0);
      this.turn.setFromAxisAngle(this.motionAxis, rotationAngle(phase, this.motion.dockingStops));
      this.mesh.quaternion.copy(this.baseQuat).multiply(this.turn);
    } else if (this.motion) {
      const m = this.motion;
      const t = time * m.frequency * Math.PI * 2 + (m.phase ?? 0);
      const offset = oscillationOffset(t, m.dwellFraction) * (m.amplitude ?? 1);
      this.mesh.position.set(
        this.basePos.x + this.motionAxis.x * offset,
        this.basePos.y + this.motionAxis.y * offset,
        this.basePos.z + this.motionAxis.z * offset,
      );
    }
    // Decay the launch flash back toward the subtle base intensity.
    this.mat.emissiveIntensity = 0.22 + 0.88 * Math.exp(-Math.max(0, time - this.lastPulse) * 12);
  }
}
