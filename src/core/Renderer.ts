import * as THREE from 'three';
import { Config } from './Config';

export class Renderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly envMap: THREE.Texture;

  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const sky = this.makeSkyTexture();
    this.scene.background = sky;

    // Atmospheric fog — pulls distant geometry into the deep-blue void.
    this.scene.fog = new THREE.Fog(new THREE.Color('#0b1030'), 22, 60);

    // Generate PMREM environment map from the sky for PBR reflections.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.envMap = pmrem.fromEquirectangular(sky).texture;
    this.scene.environment = this.envMap;
    pmrem.dispose();

    const c = Config.camera;
    this.camera = new THREE.PerspectiveCamera(
      c.fov,
      container.clientWidth / container.clientHeight,
      c.near,
      c.far,
    );
    this.camera.position.set(c.position.x, c.position.y, c.position.z);
    this.camera.lookAt(c.lookAt.x, c.lookAt.y, c.lookAt.z);

    this.addLights();

    window.addEventListener('resize', () => this.onResize(container));
  }

  private makeSkyTexture(): THREE.Texture {
    // Vertical gradient designed for ACES tonemapping — colors are punchy
    // because the tonemapper compresses them on output.
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 1024;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0.00, '#070a1c');   // zenith — deep cosmic blue
    g.addColorStop(0.30, '#1a2255');
    g.addColorStop(0.55, '#3a3e7a');   // mid — violet band
    g.addColorStop(0.72, '#54447a');   // warm-cool seam
    g.addColorStop(0.86, '#1d1430');
    g.addColorStop(1.00, '#04050b');   // nadir — near-black
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 1024);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.mapping = THREE.EquirectangularReflectionMapping;
    return tex;
  }

  private addLights(): void {
    // Hemisphere fill: sky tint above, deep purple below — contextual ambient.
    const hemi = new THREE.HemisphereLight(0x6c84d8, 0x1a0e2a, 0.55);
    this.scene.add(hemi);

    // Key light: warm sun-ish, casts shadows. Drives form & shadow direction.
    const key = new THREE.DirectionalLight(0xffd9a8, 2.6);
    key.position.set(8, 14, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 50;
    const span = 14;
    key.shadow.camera.left = -span;
    key.shadow.camera.right = span;
    key.shadow.camera.top = span;
    key.shadow.camera.bottom = -span;
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.04;
    key.shadow.radius = 6;
    key.shadow.blurSamples = 16;
    this.scene.add(key);

    // Rim light: cool cyan, no shadow. Carves the silhouette from behind.
    const rim = new THREE.DirectionalLight(0x88c8ff, 1.1);
    rim.position.set(-7, 5, -9);
    this.scene.add(rim);

    // Subtle warm bounce from below to fake floor radiosity on undersides.
    const bounce = new THREE.DirectionalLight(0xffb886, 0.35);
    bounce.position.set(0, -6, 4);
    this.scene.add(bounce);
  }

  private onResize(container: HTMLElement): void {
    const w = container.clientWidth;
    const h = container.clientHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
