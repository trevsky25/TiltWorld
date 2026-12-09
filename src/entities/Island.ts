import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Config } from '../core/Config';
import { clamp } from '../utils/math';

function disposeRecursive(obj: THREE.Object3D): void {
  obj.traverse((node) => {
    const mesh = node as THREE.Mesh;
    mesh.geometry?.dispose?.();
    const mat = mesh.material;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose?.());
    else mat?.dispose?.();
  });
}

// Tilt container. All level geometry parents off `group`.
// Kinematic Rapier bodies are registered here so they can be driven by the
// group's world transform each physics step.
export interface Animatable {
  animate(time: number): void;
}

export class Island {
  readonly group: THREE.Group;
  private kinematics: { mesh: THREE.Object3D; body: RAPIER.RigidBody }[] = [];
  private animated: Animatable[] = [];
  private tmpVec = new THREE.Vector3();
  private tmpQuat = new THREE.Quaternion();

  private previousRoll = 0;
  private previousPitch = 0;
  private rollSpeed = 0;
  private pitchSpeed = 0;
  private currentRoll = 0;
  private currentPitch = 0;

  constructor(
    scene: THREE.Scene,
    private world: RAPIER.World,
  ) {
    this.group = new THREE.Group();
    scene.add(this.group);
  }

  // Tear down everything attached to the island for the current level:
  // remove all physics bodies, remove + dispose every visual child.
  clear(): void {
    for (const { body } of this.kinematics) {
      this.world.removeRigidBody(body);
    }
    this.kinematics.length = 0;
    this.animated.length = 0;

    while (this.group.children.length > 0) {
      const child = this.group.children[0];
      this.group.remove(child);
      disposeRecursive(child);
    }
    this.resetTilt();
  }

  registerKinematic(mesh: THREE.Object3D, body: RAPIER.RigidBody): void {
    mesh.getWorldPosition(this.tmpVec);
    mesh.getWorldQuaternion(this.tmpQuat);
    body.setTranslation(this.tmpVec, true);
    body.setRotation(this.tmpQuat, true);
    this.kinematics.push({ mesh, body });
  }

  registerAnimated(item: Animatable): void {
    this.animated.push(item);
  }

  // Run all per-frame local animations BEFORE the physics step so
  // syncPhysics picks up the animated transform.
  animateAll(time: number): void {
    for (const a of this.animated) a.animate(time);
  }

  updateTilt(targetRoll: number, targetPitch: number, dt: number): void {
    this.previousRoll = this.currentRoll;
    this.previousPitch = this.currentPitch;
    // Bounded acceleration prevents a sudden cursor move from catapulting a resting marble.
    const response = -Math.log(Config.island.tiltSmoothing);
    const accelerate = (target: number, angle: number, speed: number) => {
      const desired = response * response * (target - angle) - 2 * response * speed;
      const acceleration = clamp(desired, -Config.island.maxAcceleration, Config.island.maxAcceleration);
      return clamp(speed + acceleration * dt, -Config.island.maxAngularSpeed, Config.island.maxAngularSpeed);
    };
    this.rollSpeed = accelerate(targetRoll, this.currentRoll, this.rollSpeed);
    this.pitchSpeed = accelerate(targetPitch, this.currentPitch, this.pitchSpeed);
    this.currentRoll += this.rollSpeed * dt;
    this.currentPitch += this.pitchSpeed * dt;
    this.group.rotation.set(this.currentPitch, 0, this.currentRoll);
    this.group.updateMatrixWorld(true);
  }

  sync(alpha: number): void {
    this.group.rotation.set(
      THREE.MathUtils.lerp(this.previousPitch, this.currentPitch, alpha),
      0,
      THREE.MathUtils.lerp(this.previousRoll, this.currentRoll, alpha),
    );
  }

  resetTilt(): void {
    this.previousRoll = this.previousPitch = 0;
    this.rollSpeed = this.pitchSpeed = 0;
    this.currentRoll = 0;
    this.currentPitch = 0;
    this.group.rotation.set(0, 0, 0);
    this.group.updateMatrixWorld(true);
  }

  // Drive every registered kinematic body from its mesh's current world transform.
  syncPhysics(teleport = false): void {
    for (const { mesh, body } of this.kinematics) {
      mesh.getWorldPosition(this.tmpVec);
      mesh.getWorldQuaternion(this.tmpQuat);
      if (teleport) {
        body.setTranslation(this.tmpVec, true);
        body.setRotation(this.tmpQuat, true);
      }
      body.setNextKinematicTranslation(this.tmpVec);
      body.setNextKinematicRotation(this.tmpQuat);
    }
  }

  // Convert a position expressed in island-local space to world coordinates.
  localToWorld(local: THREE.Vector3, out: THREE.Vector3 = new THREE.Vector3()): THREE.Vector3 {
    out.copy(local);
    this.group.localToWorld(out);
    return out;
  }
}
