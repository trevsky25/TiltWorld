import * as THREE from 'three';

// Speed-modulated fading trail. Effective length and brightness scale with
// the marble's velocity — long bright streak when launched, nothing at rest.
export class MarbleTrail {
  private line: THREE.Line;
  private positions: Float32Array;
  private colors: Float32Array;
  private buffer: THREE.Vector3[];
  private readonly maxPoints: number;
  private readonly headColor = new THREE.Color(0xa0e8ff);
  // Smoothed length (in points) so the tail eases in/out instead of snapping.
  private smoothedLen = 0;

  constructor(scene: THREE.Scene, maxPoints = 120) {
    this.maxPoints = maxPoints;
    this.positions = new Float32Array(maxPoints * 3);
    this.colors = new Float32Array(maxPoints * 3);
    this.buffer = [];

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geometry.setDrawRange(0, 0);

    const material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.line = new THREE.Line(geometry, material);
    this.line.frustumCulled = false;
    scene.add(this.line);
  }

  // marbleSpeed: m/s. Longer/brighter trail at higher speeds.
  update(marbleWorldPos: THREE.Vector3, marbleSpeed: number, dt: number): void {
    this.buffer.push(marbleWorldPos.clone());
    if (this.buffer.length > this.maxPoints) this.buffer.shift();

    // Map speed → desired visible length (0..maxPoints). 6 m/s ≈ full length.
    const speedNorm = Math.min(1, marbleSpeed / 6);
    const targetLen = Math.floor(8 + speedNorm * (this.maxPoints - 8));
    // Ease the visible length so the tail doesn't pop on speed changes.
    const k = 1 - Math.pow(0.0001, dt);
    this.smoothedLen += (targetLen - this.smoothedLen) * k;

    const drawLen = Math.min(Math.floor(this.smoothedLen), this.buffer.length);
    if (drawLen === 0) {
      this.line.geometry.setDrawRange(0, 0);
      return;
    }
    const start = this.buffer.length - drawLen;
    const intensity = 0.4 + speedNorm * 0.9;
    for (let i = 0; i < drawLen; i++) {
      const p = this.buffer[start + i];
      this.positions[i * 3 + 0] = p.x;
      this.positions[i * 3 + 1] = p.y;
      this.positions[i * 3 + 2] = p.z;
      const t = i / Math.max(1, drawLen - 1);
      this.colors[i * 3 + 0] = this.headColor.r * t * intensity;
      this.colors[i * 3 + 1] = this.headColor.g * t * intensity;
      this.colors[i * 3 + 2] = this.headColor.b * t * intensity;
    }
    const geom = this.line.geometry;
    (geom.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (geom.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    geom.setDrawRange(0, drawLen);
  }

  reset(): void {
    this.buffer.length = 0;
    this.smoothedLen = 0;
    this.line.geometry.setDrawRange(0, 0);
  }
}
