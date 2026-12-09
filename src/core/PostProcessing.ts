import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

export class PostProcessing {
  private composer: EffectComposer;
  private contactShadows: SSAOPass;
  private antialias = new ShaderPass(FXAAShader);

  constructor(
    private renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
  ) {
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));
    this.contactShadows = new SSAOPass(scene, camera, 1, 1, 12);
    this.contactShadows.kernelRadius = 0.66;
    this.contactShadows.minDistance = 0.00015;
    this.contactShadows.maxDistance = 0.007;
    this.composer.addPass(this.contactShadows);
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.23, 0.32, 1.32));
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.antialias);
    this.onResize();
    window.addEventListener('resize', () => this.onResize());
  }

  private onResize(): void {
    const { clientWidth: width, clientHeight: height } = this.renderer.domElement;
    this.composer.setSize(width, height);
    this.contactShadows.setSize(Math.max(1, Math.round(width * 0.6)), Math.max(1, Math.round(height * 0.6)));
    const ratio = this.renderer.getPixelRatio();
    this.antialias.uniforms.resolution.value.set(1 / (width * ratio), 1 / (height * ratio));
  }

  render(): void {
    this.composer.render();
  }
}
