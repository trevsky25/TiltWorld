import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Config } from '../core/Config';

export class Marble {
  readonly mesh: THREE.Mesh;
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;

  private surface: unknown = 'normal';
  grounded = false;

  private prevPos = new THREE.Vector3();
  private prevQuat = new THREE.Quaternion();
  private currPos = new THREE.Vector3();
  private currQuat = new THREE.Quaternion();

  constructor(scene: THREE.Scene, world: RAPIER.World) {
    const { radius, mass, friction, restitution, linearDamping, angularDamping, startPosition } =
      Config.marble;

    const geometry = new THREE.SphereGeometry(radius, 48, 32);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0x8c879c,
      roughness: 0.13,
      metalness: 0.96,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.1,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.998, 0.007, 8, 64),
      new THREE.MeshStandardMaterial({ color: 0xd79c46, metalness: 0.78, roughness: 0.24 }),
    );
    band.rotation.x = 0.58;
    this.mesh.add(band);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);

    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(startPosition.x, startPosition.y, startPosition.z)
      .setLinearDamping(linearDamping)
      .setAngularDamping(angularDamping)
      .setCcdEnabled(true);
    this.body = world.createRigidBody(bodyDesc);

    const colliderDesc = RAPIER.ColliderDesc.ball(radius)
      .setDensity(mass / ((4 / 3) * Math.PI * radius * radius * radius))
      .setFriction(friction)
      .setRestitution(restitution)
      // Emit contact-force events only on real impacts (threshold >> the
      // ~13 N rolling-gravity contact). Also enable collision events so
      // sensor-based mechanics (pads, collectibles) get notified.
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS | RAPIER.ActiveEvents.COLLISION_EVENTS)
      .setContactForceEventThreshold(35.0);
    this.collider = world.createCollider(colliderDesc, this.body);

    this.snapshotTransforms();
    this.prevPos.copy(this.currPos);
    this.prevQuat.copy(this.currQuat);
  }

  snapshotTransforms(): void {
    this.prevPos.copy(this.currPos);
    this.prevQuat.copy(this.currQuat);
    const t = this.body.translation();
    const r = this.body.rotation();
    this.currPos.set(t.x, t.y, t.z);
    this.currQuat.set(r.x, r.y, r.z, r.w);
  }

  sync(alpha: number): void {
    this.mesh.position.lerpVectors(this.prevPos, this.currPos, alpha);
    this.mesh.quaternion.copy(this.prevQuat).slerp(this.currQuat, alpha);
  }

  respawn(worldPos: THREE.Vector3): void {
    this.surface = 'normal';
    this.grounded = false;
    this.applyTuning();
    this.body.setTranslation({ x: worldPos.x, y: worldPos.y, z: worldPos.z }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);

    this.currPos.copy(worldPos);
    this.currQuat.set(0, 0, 0, 1);
    this.prevPos.copy(this.currPos);
    this.prevQuat.copy(this.currQuat);
    this.mesh.position.copy(this.currPos);
    this.mesh.quaternion.copy(this.currQuat);
  }

  worldPosition(out: THREE.Vector3): THREE.Vector3 {
    const t = this.body.translation();
    out.set(t.x, t.y, t.z);
    return out;
  }

  linearVelocity(out: THREE.Vector3): THREE.Vector3 {
    const v = this.body.linvel();
    out.set(v.x, v.y, v.z);
    return out;
  }

  updateContact(world: RAPIER.World): void {
    this.grounded = false;
    let surface: unknown = 'normal';
    world.contactPairsWith(this.collider, (other) => {
      world.contactPair(this.collider, other, (manifold) => {
        if (manifold.numSolverContacts() === 0 || Math.abs(manifold.normal().y) < 0.45) return;
        this.grounded = true;
        const touched = other.parent()?.userData;
        if (touched === 'sticky' || (touched === 'ice' && surface !== 'sticky')) surface = touched;
      });
    });
    if (surface !== this.surface) {
      this.surface = surface;
      this.applyTuning();
    }
  }

  // Live-tunable knobs (used by the Tweakpane dev panel).
  applyTuning(): void {
    const m = Config.marble;
    const sticky = this.surface === 'sticky';
    const ice = this.surface === 'ice';
    this.body.setLinearDamping(sticky ? m.stickyLinearDamping : ice ? m.iceDamping : m.linearDamping);
    this.body.setAngularDamping(sticky ? m.stickyAngularDamping : ice ? m.iceDamping : m.angularDamping);
    this.collider.setMass(m.mass);
    this.collider.setFriction(m.friction);
    this.collider.setRestitution(m.restitution);
  }
}
