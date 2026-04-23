import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Bloom-driven post pipeline. Tonemapping happens in OutputPass (the
// renderer's toneMapping is preserved through the chain).
export class PostProcessing {
  readonly composer: EffectComposer;
  private bloom: UnrealBloomPass;

  constructor(
    private renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
  ) {
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));

    const dom = renderer.domElement;
    const size = new THREE.Vector2(dom.clientWidth, dom.clientHeight);
    // strength, radius, threshold — selectively blooms emissive surfaces +
    // chrome highlights + the goal beam without nuking the rest.
    this.bloom = new UnrealBloomPass(size, 0.85, 0.55, 0.78);
    this.composer.addPass(this.bloom);

    this.composer.addPass(new OutputPass());

    window.addEventListener('resize', () => this.onResize());
  }

  private onResize(): void {
    const dom = this.renderer.domElement;
    this.composer.setSize(dom.clientWidth, dom.clientHeight);
  }

  render(): void {
    this.composer.render();
  }
}
