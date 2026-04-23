import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Island } from './Island';

export interface GoalOptions {
  position: { x: number; y: number; z: number };
  size: { x: number; y: number; z: number };
  holeRadius?: number;
  color?: number;
}

// Golf-hole goal with an emissive teal rim ring around the hole.
export class Goal {
  readonly mesh: THREE.Mesh;
  readonly cupFloorMesh: THREE.Mesh;
  readonly platformBody: RAPIER.RigidBody;
  readonly cupFloorBody: RAPIER.RigidBody;
  readonly holeRadius: number;

  private ring: THREE.Mesh;
  private ringMat: THREE.MeshStandardMaterial;
  private armed = true;

  private readonly localCenter: THREE.Vector3;
  private readonly platformTopLocalY: number;
  private tmpLocal = new THREE.Vector3();

  constructor(island: Island, world: RAPIER.World, opts: GoalOptions) {
    this.holeRadius = opts.holeRadius ?? 0.5;
    this.localCenter = new THREE.Vector3(opts.position.x, opts.position.y, opts.position.z);
    this.platformTopLocalY = opts.position.y + opts.size.y / 2;

    // --- Slab with circular hole: visual mesh + matching trimesh collider ---
    const shape = new THREE.Shape();
    const hx = opts.size.x / 2;
    const hz = opts.size.z / 2;
    shape.moveTo(-hx, -hz);
    shape.lineTo( hx, -hz);
    shape.lineTo( hx,  hz);
    shape.lineTo(-hx,  hz);
    shape.lineTo(-hx, -hz);
    const holePath = new THREE.Path();
    holePath.absarc(0, 0, this.holeRadius, 0, Math.PI * 2, true);
    shape.holes.push(holePath);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: opts.size.y,
      bevelEnabled: false,
      curveSegments: 64,
    });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, -opts.size.y / 2, 0);
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      color: opts.color ?? 0x7c8aa0,
      roughness: 0.78,
      metalness: 0.08,
      envMapIntensity: 0.55,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.copy(this.localCenter);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    island.group.add(this.mesh);

    const positions = new Float32Array(geometry.getAttribute('position').array);
    const indexAttr = geometry.getIndex();
    const indices = indexAttr
      ? new Uint32Array(indexAttr.array)
      : (() => {
          const n = positions.length / 3;
          const arr = new Uint32Array(n);
          for (let i = 0; i < n; i++) arr[i] = i;
          return arr;
        })();
    this.platformBody = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    world.createCollider(
      RAPIER.ColliderDesc.trimesh(positions, indices)
        .setFriction(0.6)
        .setRestitution(0.05),
      this.platformBody,
    );
    island.registerKinematic(this.mesh, this.platformBody);

    // --- Cup floor: pure-black dark disc + thin cylinder collider ---
    const platformBottomLocalY = opts.position.y - opts.size.y / 2;
    const cupFloorGeometry = new THREE.CircleGeometry(this.holeRadius * 0.98, 48);
    cupFloorGeometry.rotateX(-Math.PI / 2);
    const cupFloorMaterial = new THREE.MeshStandardMaterial({
      color: 0x000000,
      roughness: 1.0,
      metalness: 0.0,
    });
    this.cupFloorMesh = new THREE.Mesh(cupFloorGeometry, cupFloorMaterial);
    this.cupFloorMesh.position.set(opts.position.x, platformBottomLocalY + 0.005, opts.position.z);
    this.cupFloorMesh.receiveShadow = true;
    island.group.add(this.cupFloorMesh);

    this.cupFloorBody = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    world.createCollider(
      RAPIER.ColliderDesc.cylinder(0.02, this.holeRadius * 0.98)
        .setFriction(0.5)
        .setRestitution(0.0),
      this.cupFloorBody,
    );
    island.registerKinematic(this.cupFloorMesh, this.cupFloorBody);

    // --- Emissive rim ring around the hole (bloom magnet) ---
    const ringGeometry = new THREE.TorusGeometry(this.holeRadius * 1.04, 0.035, 16, 96);
    ringGeometry.rotateX(Math.PI / 2);
    this.ringMat = new THREE.MeshStandardMaterial({
      color: 0x66ffd0,
      emissive: 0x44ffc0,
      emissiveIntensity: 2.4,
      roughness: 0.35,
      metalness: 0.4,
    });
    this.ring = new THREE.Mesh(ringGeometry, this.ringMat);
    this.ring.position.set(opts.position.x, this.platformTopLocalY + 0.005, opts.position.z);
    island.group.add(this.ring);
  }

  contains(marbleWorldPos: THREE.Vector3, island: Island): boolean {
    if (!this.armed) return false;
    this.tmpLocal.copy(marbleWorldPos);
    island.group.worldToLocal(this.tmpLocal);
    const dx = this.tmpLocal.x - this.localCenter.x;
    const dz = this.tmpLocal.z - this.localCenter.z;
    return dx * dx + dz * dz < this.holeRadius * this.holeRadius
        && this.tmpLocal.y < this.platformTopLocalY;
  }

  // Levels with collectibles call setArmed(false) at load and setArmed(true)
  // when all are collected. The visual ring shifts color/glow to match.
  setArmed(armed: boolean): void {
    this.armed = armed;
    if (armed) {
      this.ringMat.color.set(0x66ffd0);
      this.ringMat.emissive.set(0x44ffc0);
    } else {
      this.ringMat.color.set(0x4a5566);
      this.ringMat.emissive.set(0x222a36);
    }
  }

  // Pulse the ring to give the goal a heartbeat (dim when not armed).
  animate(time: number): void {
    if (this.armed) {
      this.ringMat.emissiveIntensity = 1.8 + Math.sin(time * 2.4) * 0.7;
    } else {
      this.ringMat.emissiveIntensity = 0.25 + Math.sin(time * 1.2) * 0.1;
    }
  }
}
