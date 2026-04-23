import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Animatable, Island } from './Island';

export interface CollectibleOptions {
  position: { x: number; y: number; z: number };
  radius?: number;
}

// Floating gem the marble must touch. Sensor collider; collection is
// triggered by Game when a collision-start event fires between the marble
// and this collider.
export class Collectible implements Animatable {
  readonly mesh: THREE.Mesh;
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  readonly radius: number;
  collected = false;

  private mat: THREE.MeshStandardMaterial;
  private floatBaseY: number;

  constructor(island: Island, world: RAPIER.World, opts: CollectibleOptions) {
    this.radius = opts.radius ?? 0.22;

    const geom = new THREE.OctahedronGeometry(this.radius, 0);
    this.mat = new THREE.MeshStandardMaterial({
      color: 0xffe080,
      emissive: 0xffc040,
      emissiveIntensity: 2.4,
      roughness: 0.25,
      metalness: 0.55,
    });
    this.mesh = new THREE.Mesh(geom, this.mat);
    this.mesh.position.set(opts.position.x, opts.position.y, opts.position.z);
    this.mesh.castShadow = true;
    this.floatBaseY = opts.position.y;

    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    const colDesc = RAPIER.ColliderDesc
      .ball(this.radius * 1.4)
      .setSensor(true)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    this.collider = world.createCollider(colDesc, this.body);

    island.group.add(this.mesh);
    island.registerKinematic(this.mesh, this.body);
    island.registerAnimated(this);
  }

  animate(time: number): void {
    if (this.collected) return;
    this.mesh.position.y = this.floatBaseY + Math.sin(time * 2.4) * 0.08;
    this.mesh.rotation.y = time * 1.6;
    this.mesh.rotation.x = time * 0.8;
  }

  collect(): void {
    if (this.collected) return;
    this.collected = true;
    this.mesh.visible = false;
    // Park the body well outside any future intersections so further events
    // for this collectible never fire (cleanup happens at level unload).
    this.body.setTranslation({ x: 0, y: -1000, z: 0 }, true);
  }
}
