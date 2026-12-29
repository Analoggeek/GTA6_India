import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

class DepthPass extends Pass {
  scene: any; camera: any; hiddenObjects: any[]; renderTargetDepth: any; materialDepth: any;
  constructor(scene: any, camera: any, width: number, height: number, hiddenObjects: any[] = []) {
    super(); this.scene = scene; this.camera = camera; this.hiddenObjects = hiddenObjects;
    this.renderTargetDepth = new THREE.WebGLRenderTarget(width, height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.materialDepth = new THREE.MeshDepthMaterial(); this.materialDepth.depthPacking = THREE.RGBADepthPacking; this.materialDepth.blending = THREE.NoBlending;
  }
  setSize(width: number, height: number) { this.renderTargetDepth.setSize(width, height); }
  renderDepth(renderer: any) {
    const oldOverride = this.scene.overrideMaterial, oldAutoClear = renderer.autoClear, oldTarget = renderer.getRenderTarget();
    const oldClearColor = new THREE.Color(); renderer.getClearColor(oldClearColor); const oldClearAlpha = renderer.getClearAlpha();
    const hidden = this.hiddenObjects.filter(Boolean).map(object => ({ object, visible: object.visible }));
    try {
      hidden.forEach(({ object }) => { object.visible = false; });
      this.scene.overrideMaterial = this.materialDepth; renderer.autoClear = false; renderer.setClearColor(0xffffff, 1);
      renderer.setRenderTarget(this.renderTargetDepth); renderer.clear(); renderer.render(this.scene, this.camera);
    } finally {
      this.scene.overrideMaterial = oldOverride; renderer.autoClear = oldAutoClear; renderer.setClearColor(oldClearColor, oldClearAlpha); renderer.setRenderTarget(oldTarget);
      hidden.forEach(({ object, visible }) => { object.visible = visible; });
    }
  }
  dispose() { this.renderTargetDepth.dispose(); this.materialDepth.dispose(); }
}

class VolumetricFogPass extends DepthPass {
  material: any; fsQuad: any; uniforms: any;
  constructor(scene: any, camera: any, width: number, height: number, hiddenObjects: any[]) {
    super(scene, camera, width, height, hiddenObjects);
    this.uniforms = {
      tDiffuse: { value: null }, tDepth: { value: this.renderTargetDepth.texture }, fogColor: { value: new THREE.Color('#d4c7ad') },
      time: { value: 0 }, density: { value: .018 }, nearClip: { value: camera.near }, farClip: { value: camera.far },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
      fragmentShader: `#include <packing>
        uniform sampler2D tDiffuse;uniform sampler2D tDepth;uniform vec3 fogColor;uniform float time;uniform float density;uniform float nearClip;uniform float farClip;varying vec2 vUv;
        float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash21(i),hash21(i+vec2(1.0,0.0)),f.x),mix(hash21(i+vec2(0.0,1.0)),hash21(i+vec2(1.0,1.0)),f.x),f.y);}
        void main(){
          vec4 color=texture2D(tDiffuse,vUv);float depth=unpackRGBAToDepth(texture2D(tDepth,vUv));float viewZ=perspectiveDepthToViewZ(depth,nearClip,farClip);float dist=max(0.0,-viewZ);
          float wisps=noise21(vec2(vUv.x*7.0+time*.025,dist*.09-time*.04));float fog=clamp((1.0-exp(-dist*density))*(.72+wisps*.38),0.0,.88);vec3 volume=mix(fogColor,vec3(1.0,.91,.76),wisps*.12);
          gl_FragColor=vec4(mix(color.rgb,volume,fog),1.0);
        }`,
    });
    this.fsQuad = new FullScreenQuad(this.material);
  }
  render(renderer: any, writeBuffer: any, readBuffer: any, deltaTime = 0) {
    this.renderDepth(renderer); this.uniforms.tDiffuse.value = readBuffer.texture; this.uniforms.time.value += deltaTime;
    this.uniforms.nearClip.value = this.camera.near; this.uniforms.farClip.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fsQuad.render(renderer);
  }
  dispose() { super.dispose(); this.material.dispose(); this.fsQuad.dispose(); }
}

class SafeBokehPass extends BokehPass {
  hiddenObjects: any[];
  constructor(scene: any, camera: any, params: any, hiddenObjects: any[]) { super(scene, camera, params); this.hiddenObjects = hiddenObjects; }
  setSize(width: number, height: number) { this.renderTargetDepth.setSize(width, height); this.uniforms.aspect.value = width / height; }
  render(renderer: any, writeBuffer: any, readBuffer: any, deltaTime?: number, maskActive?: boolean) {
    const hidden = this.hiddenObjects.filter(Boolean).map(object => ({ object, visible: object.visible }));
    try { hidden.forEach(({ object }) => { object.visible = false; }); super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive); }
    finally { hidden.forEach(({ object, visible }) => { object.visible = visible; }); }
  }
  dispose() { this.renderTargetDepth.dispose(); this.materialDepth.dispose(); this.materialBokeh.dispose(); this.fsQuad.dispose(); }
}

export class RenderPipeline {
  composer: any; renderPass: any; bloomPass: any; fogPass: VolumetricFogPass; dofPass: SafeBokehPass; advanced = false;
  constructor(renderer: any, scene: any, camera: any, width: number, height: number, hiddenObjects: any[]) {
    this.composer = new EffectComposer(renderer);
    // r128 tone-maps and encodes built-in materials while rendering offscreen.
    // Keep the composer targets in the same sRGB space as the final canvas.
    this.composer.renderTarget1.texture.encoding = THREE.sRGBEncoding;
    this.composer.renderTarget2.texture.encoding = THREE.sRGBEncoding;
    this.renderPass = new RenderPass(scene, camera);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), .08, .35, 1.1);
    this.fogPass = new VolumetricFogPass(scene, camera, width, height, hiddenObjects);
    this.dofPass = new SafeBokehPass(scene, camera, { focus: 10, aspect: width / height, aperture: .00025, maxblur: .0015, width, height }, hiddenObjects);
    this.composer.addPass(this.renderPass); this.composer.addPass(this.bloomPass); this.composer.addPass(this.fogPass); this.composer.addPass(this.dofPass);
    this.setSize(width, height, renderer.getPixelRatio()); this.setQuality('balanced', false);
  }
  setSize(width: number, height: number, pixelRatio: number) { this.composer.setPixelRatio(pixelRatio); this.composer.setSize(width, height); }
  setQuality(quality: string, mobile: boolean) {
    this.advanced = quality === 'high' && !mobile; this.bloomPass.enabled = this.advanced; this.fogPass.enabled = this.advanced; this.dofPass.enabled = this.advanced;
    this.fogPass.uniforms.density.value = quality === 'high' ? .004 : .006;
  }
  usesPostProcessing() { return this.bloomPass.enabled || this.fogPass.enabled || this.dofPass.enabled; }
  render(deltaTime: number, time: number, focus: number) {
    this.fogPass.uniforms.time.value = time - deltaTime; this.dofPass.uniforms.focus.value = focus;
    this.dofPass.uniforms.nearClip.value = this.dofPass.camera.near; this.dofPass.uniforms.farClip.value = this.dofPass.camera.far;
    this.composer.render(deltaTime);
  }
  dispose() {
    this.bloomPass.dispose(); this.fogPass.dispose(); this.dofPass.dispose(); this.composer.renderTarget1.dispose(); this.composer.renderTarget2.dispose();
    this.composer.copyPass?.fsQuad?.dispose(); this.composer.copyPass?.material?.dispose();
  }
}
