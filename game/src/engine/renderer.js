// Renderização: WebGL2 com sombras, névoa, tone mapping filmico e um pós-processamento próprio
// (bloom, grão de filme, vinheta, aberração, gradação de cor, sangue na tela e fade).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const QUALITY = {
  baixa: { pixelRatio: 0.75, shadow: 1024, flashShadow: 512, bloom: false, maxLights: 5 },
  media: { pixelRatio: 1.0, shadow: 2048, flashShadow: 1024, bloom: true, maxLights: 8 },
  alta: { pixelRatio: 1.0, shadow: 4096, flashShadow: 2048, bloom: true, maxLights: 10 },
};

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.06 },
    uVignette: { value: 0.55 },
    uAberration: { value: 0.0015 },
    uHurt: { value: 0 },       // 0..1 sangue nas bordas (vida baixa)
    uHit: { value: 0 },        // pancada do golpe, some rápido
    uFade: { value: 0 },       // 0 = imagem, 1 = preto
    uGamma: { value: 1.0 },    // brilho escolhido na calibração
    uSaturation: { value: 0.82 },
    uLift: { value: new THREE.Vector3(0.012, 0.016, 0.02) },
    uGain: { value: new THREE.Vector3(1.04, 1.0, 0.95) },
    uFlash: { value: 0 },      // relâmpago
    uAspect: { value: 1.7 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uGrain, uVignette, uAberration, uHurt, uHit, uFade, uGamma, uSaturation, uFlash, uAspect;
    uniform vec3 uLift, uGain;
    varying vec2 vUv;
    float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      float r2 = dot(c*vec2(uAspect,1.0), c*vec2(uAspect,1.0));
      // pancada: a imagem empurra um pouco pra fora
      uv -= c * uHit * 0.025;
      float ab = uAberration * (1.0 + uHit*6.0 + uHurt*2.0);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + c*ab).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - c*ab).b;
      // gradação: levanta os pretos pro azul, aquece as luzes
      col = col * uGain + uLift * (1.0 - col);
      float l = dot(col, vec3(0.2126,0.7152,0.0722));
      col = mix(vec3(l), col, uSaturation);
      col = pow(max(col, 0.0), vec3(1.0/uGamma));
      // relâmpago: clarão frio
      col += vec3(0.55,0.62,0.75) * uFlash * 0.18;
      // vinheta
      float vig = smoothstep(1.25, 0.25, r2 * (1.0 + uVignette));
      col *= mix(1.0, vig, 0.85);
      // sangue nas bordas: veias escuras que pulsam
      float edge = smoothstep(0.18, 0.95, r2);
      float veins = noise(uv*vec2(9.0,6.0) + uTime*0.05) * noise(uv*23.0 - uTime*0.03);
      float blood = clamp(edge * (uHurt*1.4) + veins*edge*uHurt*0.8 + uHit*edge*1.6, 0.0, 1.0);
      col = mix(col, col*vec3(0.35,0.03,0.02) + vec3(0.09,0.0,0.0), blood);
      // grão de filme
      float g = hash(uv*vec2(1920.0,1080.0) + fract(uTime*7.13)*100.0) - 0.5;
      col += g * uGrain * (0.6 + 0.4*(1.0-l));
      col *= 1.0 - uFade;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export class Renderer {
  constructor(canvas, settings) {
    this.settings = settings;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    const r = this.renderer;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.12;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.composer = null;
    this.final = null;
    this.bloom = null;
    this.size = new THREE.Vector2();
  }

  get quality() { return QUALITY[this.settings.quality] || QUALITY.media; }

  setup(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    const r = this.renderer;
    const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.6, 1.05);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.final = new ShaderPass(FinalShader);
    this.composer.addPass(this.final);
    this.applyQuality();
    this.resize();
  }

  applyQuality() {
    const q = this.quality;
    if (this.bloom) this.bloom.enabled = q.bloom;
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, 2) * this.quality.pixelRatio * (this.settings.renderScale || 1);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
    if (this.camera) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    if (this.final) this.final.uniforms.uAspect.value = w / h;
  }

  render(dt, t) {
    const u = this.final.uniforms;
    u.uTime.value = t;
    u.uGamma.value = this.settings.gamma || 1.0;
    u.uGrain.value = this.settings.grain === false ? 0 : 0.06;
    this.composer.render(dt);
  }
}
