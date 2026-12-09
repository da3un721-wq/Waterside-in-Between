/* =========================================================
   1. renderer, post
   ========================================================= */
const canvas = document.getElementById('c');
/* flat-shaded faces that shrink below a pixel make cross(dFdx, dFdy) zero -> NaN -> black blotches after bloom. guard it. */
THREE.ShaderChunk.normal_fragment_begin = THREE.ShaderChunk.normal_fragment_begin.replace('normalize( cross( fdx, fdy ) )', 'normalize( cross( fdx, fdy ) + vec3( 0.0, 1e-9, 0.0 ) )');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Q.dpr);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping; renderer.outputEncoding = THREE.LinearEncoding;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xffffff, .00032);
const camera = new THREE.PerspectiveCamera(50, 1, .2, 40000);

const gl2 = renderer.capabilities.isWebGL2;
const half = gl2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
const rtOpts = { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat };
let rt;
if (gl2 && THREE.WebGLMultisampleRenderTarget && (half || MOBILE)) { rt = new THREE.WebGLMultisampleRenderTarget(4, 4, rtOpts); rt.samples = Q.msaa || 4; }   // 가장자리 계단 현상 줄이기 (폰도)
else rt = new THREE.WebGLRenderTarget(4, 4, rtOpts);
const composer = new THREE.EffectComposer(renderer, rt);
composer.setPixelRatio(Q.dpr);
composer.addPass(new THREE.RenderPass(scene, camera));
const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), .5, .55, .9);
composer.addPass(bloom);
const finalPass = new THREE.ShaderPass({
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 }, exposure: { value: 1 }, focusY: { value: .4 },
    blur: { value: 2.0 }, vig: { value: .3 }, grain: { value: .025 }, sat: { value: 1.1 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 res; uniform float time, exposure, focusY, blur, vig, grain, sat; uniform vec3 lift, gain; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
    void main(){
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      if (!(col.r == col.r && col.g == col.g && col.b == col.b)) col = vec3(0.0);
      float dy = vUv.y - focusY;
      float r = smoothstep(0.10, 0.55, abs(dy) * (dy > 0.0 ? 1.0 : 1.35)) * blur;
      if (r > 0.25) {
        vec3 acc = col; float w = 1.0;
        for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996; float rr = sqrt(float(i) + 0.5) / 3.4641 * r;
          acc += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * rr / res).rgb; w += 1.0; }
        col = acc / w;
      }
      col = aces(col * exposure);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, sat);
      col = col * gain + lift * (1.0 - col);
      col = pow(max(col, 0.0), vec3(1.0 / 2.2));
      vec2 q = vUv - 0.5; col *= 1.0 - vig * dot(q * vec2(1.15, 1.0), q * vec2(1.15, 1.0)) * 2.0;
      float n = fract(sin(dot(vUv * res + fract(time) * 97.0, vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * grain;
      gl_FragColor = vec4(col, 1.0);
    }`
});
composer.addPass(finalPass);


