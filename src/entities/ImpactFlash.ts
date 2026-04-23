import * as THREE from 'three';

interface Flash {
  mesh: THREE.Mesh;
  age: number;
  ttl: number;
  scale: number;
}

// Pool of small additive billboard sprites that briefly bloom at impact
// points. Allocated once, reused forever — no per-frame GC churn.
export class ImpactFlash {
  private pool: Flash[] = [];
  private freeList: Flash[] = [];
  private readonly material: THREE.MeshBasicMaterial;
  private readonly geometry: THREE.PlaneGeometry;
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly cameraQuat = new THREE.Quaternion();

  constructor(scene: THREE.Scene, count = 24, color = 0xfff1b8) {
    this.geometry = new THREE.PlaneGeometry(1, 1);
    this.material = new THREE.MeshBasicMaterial({
      color,
      map: makeRadialTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (let i = 0; i < count; i++) {
      // Clone the material so each instance can fade its own opacity, but
      // keep the texture map shared (it's read-only).
      const m = this.material.clone();
      m.map = this.material.map;
      const mesh = new THREE.Mesh(this.geometry, m);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      const flash: Flash = { mesh, age: 0, ttl: 0, scale: 0 };
      this.pool.push(flash);
      this.freeList.push(flash);
    }
  }

  spawn(worldPos: THREE.Vector3, magnitude: number): void {
    const flash = this.freeList.pop();
    if (!flash) return;
    flash.age = 0;
    flash.ttl = 0.18 + Math.min(0.18, magnitude * 0.012);
    flash.scale = 0.25 + Math.min(0.6, magnitude * 0.045);
    flash.mesh.position.copy(worldPos);
    flash.mesh.scale.setScalar(flash.scale);
    flash.mesh.visible = true;
    (flash.mesh.material as THREE.MeshBasicMaterial).opacity = 1.0;
  }

  // Update all live flashes — billboard them, fade, scale up briefly.
  update(dt: number, camera: THREE.PerspectiveCamera): void {
    camera.getWorldQuaternion(this.cameraQuat);
    for (const f of this.pool) {
      if (!f.mesh.visible) continue;
      f.age += dt;
      const t = f.age / f.ttl;
      if (t >= 1) {
        f.mesh.visible = false;
        this.freeList.push(f);
        continue;
      }
      // Billboard to camera.
      f.mesh.quaternion.copy(this.tmpQuat.copy(this.cameraQuat));
      // Quick pop-out then fade.
      const grow = 1 + (1 - Math.pow(1 - t, 2)) * 0.6;
      f.mesh.scale.setScalar(f.scale * grow);
      (f.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * (1 - t);
    }
  }
}

// Soft radial gradient — opaque white at center fading to fully transparent
// at the edge. Sampled by the flash plane's MeshBasicMaterial alpha so the
// rectangle disappears and we read a clean disc.
function makeRadialTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const r = size / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
