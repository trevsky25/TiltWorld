import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { LevelData } from '../levels/types';
import { Config } from './Config';

export class Renderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly home = new THREE.Vector3();
  private target = new THREE.Vector3();
  private bounds = new THREE.Box3();
  private sky: THREE.Texture;

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.91;
    container.prepend(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label', 'Tilting island and marble');
    this.scene.background = new THREE.Color('#120d1b');
    this.sky = new THREE.TextureLoader().load('/art/lunar-sky.webp', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      this.scene.background = tex;
      this.resize();
    });
    const studio = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(studio, 0.03).texture;
    this.scene.environmentIntensity = 0.52;
    this.scene.backgroundIntensity = 1.28;
    studio.dispose();
    pmrem.dispose();
    const c = Config.camera;
    this.camera = new THREE.PerspectiveCamera(c.fov, 1, c.near, c.far);
    const sun = new THREE.DirectionalLight(0xffefe0, 2.65);
    sun.position.set(-7, 8, -5);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(Config.renderer.shadowMapSize);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.1, far: 42 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.012;
    sun.shadow.bias = -0.00018;
    this.scene.add(sun, new THREE.HemisphereLight(0xd9c8ed, 0x412d56, 0.64));
    const rim = new THREE.DirectionalLight(0xbc96f7, 1.15);
    rim.position.set(4, 3, 5);
    this.scene.add(rim);
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  frame(data: LevelData): void {
    this.bounds.makeEmpty();
    for (const piece of [...data.blocks, data.goal]) {
      const pos = new THREE.Vector3(...piece.position);
      const half = new THREE.Vector3(...piece.size).multiplyScalar(0.5);
      this.bounds.expandByPoint(pos.clone().add(half));
      this.bounds.expandByPoint(pos.sub(half));
    }
    this.bounds.getCenter(this.target);
    this.resize();
  }

  private resize(): void {
    const w = this.container.clientWidth,
      h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    const aspect = w / Math.max(1, h);
    this.camera.aspect = aspect;
    const imgAspect = this.sky.image ? this.sky.image.width / this.sky.image.height : 16 / 9;
    this.sky.repeat.set(Math.min(1, aspect / imgAspect), Math.min(1, imgAspect / aspect));
    this.sky.offset.set((1 - this.sky.repeat.x) * 0.5, (1 - this.sky.repeat.y) * 0.5);
    if (!this.bounds.isEmpty()) {
      const { heading, elevation, framing } = Config.camera;
      const dir = new THREE.Vector3(
        Math.sin(heading) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(heading) * Math.cos(elevation),
      );
      const right = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
      const up = new THREE.Vector3().crossVectors(dir, right);
      const fov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) * 0.5);
      let distance = 0;
      for (const x of [this.bounds.min.x, this.bounds.max.x])
        for (const y of [this.bounds.min.y - 1.1, this.bounds.max.y + 0.4])
          for (const z of [this.bounds.min.z, this.bounds.max.z]) {
            const v = new THREE.Vector3(x, y, z).sub(this.target);
            distance = Math.max(
              distance,
              v.dot(dir) +
                framing * Math.max(Math.abs(v.dot(right)) / (fov * aspect), Math.abs(v.dot(up)) / fov),
            );
          }
      this.home.copy(this.target).addScaledVector(dir, distance);
      this.camera.position.copy(this.home);
      this.camera.lookAt(this.target);
    }
    this.camera.updateProjectionMatrix();
  }
}
