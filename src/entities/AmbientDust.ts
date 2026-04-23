import * as THREE from 'three';

// Outer-shell starfield. Particles live on a thick spherical shell well
// outside the play area (radius 18-32 from origin) so they never visually
// overlap any level, while still drifting gently to feel alive.
export class AmbientDust {
  private points: THREE.Points;
  private positions: Float32Array;
  private velocities: Float32Array;
  private readonly count: number;
  private readonly innerRadius = 18;
  private readonly outerRadius = 34;
  private readonly tmp = new THREE.Vector3();

  constructor(scene: THREE.Scene, count = 260) {
    this.count = count;
    this.positions = new Float32Array(count * 3);
    this.velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) this.seedParticle(i);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xc4d4f5,
      size: 0.08,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  private seedParticle(i: number): void {
    // Uniform direction on a sphere, radius in the safe shell.
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = this.innerRadius + Math.random() * (this.outerRadius - this.innerRadius);
    const sinPhi = Math.sin(phi);
    const xi = i * 3;
    this.positions[xi + 0] = r * sinPhi * Math.cos(theta);
    this.positions[xi + 1] = r * Math.cos(phi) + 4; // shift up so most are in the upper hemisphere
    this.positions[xi + 2] = r * sinPhi * Math.sin(theta);
    // Very slow drift so they read as distant stars rather than dust.
    this.velocities[xi + 0] = (Math.random() - 0.5) * 0.06;
    this.velocities[xi + 1] = (Math.random() - 0.5) * 0.04;
    this.velocities[xi + 2] = (Math.random() - 0.5) * 0.06;
  }

  update(dt: number): void {
    const innerSq = this.innerRadius * this.innerRadius;
    const outerSq = this.outerRadius * this.outerRadius;
    for (let i = 0; i < this.count; i++) {
      const xi = i * 3;
      this.positions[xi + 0] += this.velocities[xi + 0] * dt;
      this.positions[xi + 1] += this.velocities[xi + 1] * dt;
      this.positions[xi + 2] += this.velocities[xi + 2] * dt;
      // If a particle has drifted outside the safe shell, re-seed it.
      this.tmp.set(
        this.positions[xi + 0],
        this.positions[xi + 1] - 4,
        this.positions[xi + 2],
      );
      const distSq = this.tmp.lengthSq();
      if (distSq < innerSq || distSq > outerSq) this.seedParticle(i);
    }
    (this.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
}
