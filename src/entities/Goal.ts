import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { dressStone, addFoundation } from './LunarSurface';
import { Island } from './Island';

export interface GoalOptions {
  position: { x: number; y: number; z: number };
  size: { x: number; y: number; z: number };
  holeRadius?: number;
  color?: number;
}

// Golf-hole goal with an emissive teal rim ring around the hole.
export class Goal {
  readonly mesh: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshStandardMaterial>;
  readonly cupFloorMesh: THREE.Mesh;
  readonly platformBody: RAPIER.RigidBody;
  readonly cupFloorBody: RAPIER.RigidBody;
  readonly holeRadius: number;

  private ring: THREE.Mesh;
  private ringMat: THREE.MeshStandardMaterial;
  private halo: THREE.Mesh;
  private haloMat: THREE.MeshBasicMaterial;
  private armed = true;
  private lid: THREE.Mesh;
  private lidCollider: RAPIER.Collider;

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
      color: opts.color ?? 0xb7a6c2,
      roughness: 0.78,
      metalness: 0.08,
      envMapIntensity: 0.55,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.copy(this.localCenter);
    dressStone(this.mesh);
    addFoundation(this.mesh, opts.size);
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
    this.lid = new THREE.Mesh(new THREE.CylinderGeometry(this.holeRadius, this.holeRadius, .06, 48),
      new THREE.MeshStandardMaterial({color:0x52485f, metalness:.65, roughness:.35}));
    this.lid.position.y = opts.size.y / 2 - .03;
    this.mesh.add(this.lid);
    this.lidCollider = world.createCollider(RAPIER.ColliderDesc.cylinder(.03, this.holeRadius)
      .setTranslation(0, this.lid.position.y, 0).setFriction(.6), this.platformBody);

    // --- Cup floor: pure-black dark disc + thin cylinder collider ---
    const platformBottomLocalY = opts.position.y - opts.size.y / 2;
    const cupFloorGeometry = new THREE.CircleGeometry(this.holeRadius * 0.98, 48);
    cupFloorGeometry.rotateX(-Math.PI / 2);
    const cupFloorMaterial = new THREE.MeshStandardMaterial({
      color: 0x090711,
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
      color: 0xffcf7a,
      emissive: 0xffaa36,
      emissiveIntensity: 1.25,
      roughness: 0.68,
      metalness: 0.08,
    });
    this.ring = new THREE.Mesh(ringGeometry, this.ringMat);
    this.ring.position.set(opts.position.x, this.platformTopLocalY + 0.005, opts.position.z);
    island.group.add(this.ring);
    const orbit = new THREE.Mesh(new THREE.RingGeometry(this.holeRadius*1.47, this.holeRadius*1.49, 72),
      new THREE.MeshBasicMaterial({color:0xb48d5e, side:THREE.DoubleSide}));
    orbit.rotation.x = -Math.PI/2;
    orbit.position.copy(this.ring.position); orbit.position.y += .005;
    island.group.add(orbit);
    const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(.022,.009,.065),
      new THREE.MeshStandardMaterial({color:0x9f7741, metalness:.55, roughness:.4}), 24);
    const tick = new THREE.Object3D();
    for (let i=0; i<24; i++) {
      const a = i*Math.PI/12;
      tick.position.set(Math.sin(a)*this.holeRadius*1.64, 0, Math.cos(a)*this.holeRadius*1.64);
      tick.rotation.y = a; tick.scale.z = i%6===0 ? 1.8 : 1;
      tick.updateMatrix(); ticks.setMatrixAt(i,tick.matrix);
    }
    ticks.position.copy(orbit.position); island.group.add(ticks);

    const haloGeometry = new THREE.CircleGeometry(this.holeRadius * 1.55, 64);
    haloGeometry.rotateX(-Math.PI / 2);
    this.haloMat = new THREE.MeshBasicMaterial({
      color: 0xffcf7a,
      map: makeGlowTexture(),
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.halo = new THREE.Mesh(haloGeometry, this.haloMat);
    this.halo.position.set(opts.position.x, this.platformTopLocalY + 0.018, opts.position.z);
    this.halo.renderOrder = 3;
    island.group.add(this.halo);
  }

  contains(marbleWorldPos: THREE.Vector3, island: Island): boolean {
    if (!this.armed) return false;
    this.tmpLocal.copy(marbleWorldPos);
    island.group.worldToLocal(this.tmpLocal);
    const dx = this.tmpLocal.x - this.localCenter.x;
    const dz = this.tmpLocal.z - this.localCenter.z;
    return dx * dx + dz * dz < this.holeRadius * this.holeRadius
        && this.tmpLocal.y < this.platformTopLocalY
        && this.tmpLocal.y > this.platformTopLocalY - 0.65;
  }

  // Levels with collectibles call setArmed(false) at load and setArmed(true)
  // when all are collected. The visual ring shifts color/glow to match.
  setArmed(armed: boolean): void {
    this.armed = armed;
    this.lid.visible = !armed;
    this.lidCollider.setEnabled(!armed);
    if (armed) {
      this.ringMat.color.set(0xffcf7a);
      this.ringMat.emissive.set(0xffaa36);
      this.haloMat.color.set(0xffcf7a);
    } else {
      this.ringMat.color.set(0x4a5566);
      this.ringMat.emissive.set(0x222a36);
      this.haloMat.color.set(0x4a5566);
    }
  }

  // Pulse the ring to give the goal a heartbeat (dim when not armed).
  animate(time: number): void {
    const pulse = (Math.sin(time * 2.4) + 1) * 0.5;
    if (this.armed) {
      this.ringMat.emissiveIntensity = 0.95 + pulse * 0.42;
      this.haloMat.opacity = 0.14 + pulse * 0.1;
      this.halo.scale.setScalar(0.92 + pulse * 0.06);
    } else {
      this.ringMat.emissiveIntensity = 0.18 + pulse * 0.12;
      this.haloMat.opacity = 0.06 + pulse * 0.03;
      this.halo.scale.setScalar(0.9);
    }
  }
}

let glowTexture: THREE.CanvasTexture | undefined;
function makeGlowTexture(): THREE.CanvasTexture {
  if (glowTexture) return glowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const r = size / 2;
  const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
  gradient.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.32, 'rgba(255,255,255,0.45)');
  gradient.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  glowTexture = tex;
  return tex;
}
