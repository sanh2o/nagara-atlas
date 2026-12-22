// Renderer, camera and light shared by the city table and the district.
import * as T from './three.film.min.js';
export { T };
export const U = { uT: { value: 0 }, uEye: { value: new T.Vector3() }, uSun: { value: new T.Vector3(.4, .8, .4) }, uSunC: { value: new T.Vector3(1, .96, .88) }, uSky: { value: new T.Vector3(.6, .7, .8) }, uHaze: { value: new T.Vector3(.9, .88, .83) }, uNight: { value: 0 }, uFog: { value: new T.Vector2(1e5, 2e5) }, uShM: { value: new T.Matrix4() }, uShT: { value: null }, uShOn: { value: 0 } };
export const GL = `precision highp float;
uniform float uT,uNight,uShOn; uniform vec3 uEye,uSun,uSunC,uSky,uHaze; uniform vec2 uFog; uniform mat4 uShM; uniform sampler2D uShT;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float shade(vec3 p,vec3 n){ if(uShOn<.01) return 1.; vec4 q=uShM*vec4(p+n*.35,1.); vec3 s=q.xyz/q.w*.5+.5; if(max(abs(s.x-.5),abs(s.y-.5))>.49||s.z>1.) return 1.; float r=0.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) r+=step(s.z-.0009,texture2D(uShT,s.xy+vec2(float(i),float(j))/2048.*1.2).r); return mix(1.,r/9.,uShOn); }
vec3 light(vec3 c,vec3 n,float sh,float ao){ float d=max(0.,dot(n,uSun)); vec3 amb=mix(uSky*.55+.16,uSky*.95+.2,n.y*.5+.5); vec3 bounce=vec3(.12,.10,.07)*(1.-uNight)*max(0.,.6-n.y); return c*(uSunC*d*sh+(amb+bounce)*ao)*mix(.84,1.,uNight); }
vec3 fog(vec3 c,vec3 p){ return mix(c,uHaze,smoothstep(uFog.x,uFog.y,distance(p,uEye))); }
`;
export const mat = (v, f, o = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...(o.u || {}) }, vertexShader: GL + v, fragmentShader: GL + f, transparent: !!o.t, depthWrite: o.dw ?? !o.t, depthTest: o.dt !== false, side: o.side ?? T.FrontSide, blending: o.add ? T.AdditiveBlending : T.NormalBlending });
export function inst(geo, attrs, n) { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal']) g.setAttribute(k, geo.attributes[k]); for (const [k, [a, s]] of Object.entries(attrs)) g.setAttribute(k, new T.InstancedBufferAttribute(a, s)); g.instanceCount = n; return g; }
export const mesh = (g, m, order = 0) => { const x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; return x; };
const lerp = (a, b, t) => a + (b - a) * t, v3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
export class Stage {
  constructor(cv) {
    this.cv = cv; this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); this.r.autoClear = false; this.cam = new T.PerspectiveCamera(32, 1, 1, 5000);
    this.v = { x: 0, y: 0, z: 0, d: 200, yaw: .5, pitch: .7 }; this.g = { ...this.v }; this.lim = { d: [40, 400], pitch: [.08, 1.5] }; this.shift = [0, 0]; this.labels = []; this.hour = 10; this.shCam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
    this.rt = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048), magFilter: T.NearestFilter, minFilter: T.NearestFilter }); U.uShT.value = this.rt.depthTexture;
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.sky = new T.Scene(); this.top = { value: new T.Vector3() };
    this.sky.add(mesh(q, mat('varying vec2 q; void main(){q=position.xy;gl_Position=vec4(position.xy,1.,1.);}', 'varying vec2 q; uniform vec3 uTop; void main(){float y=q.y*.5+.5; vec3 c=mix(uHaze,uTop,smoothstep(.45,1.15,y)); c*=1.-.10*dot(q,q)*.5; gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);}', { u: { uTop: this.top }, dt: false, dw: false }))); this.input();
  }
  size(w, h, dpr) { this.w = w; this.h = h; this.r.setPixelRatio(Math.min(dpr || 1, 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; }
  fly(g, ms = 1600) { if (g.yaw !== undefined) { while (g.yaw - this.v.yaw > Math.PI) g.yaw -= 2 * Math.PI; while (g.yaw - this.v.yaw < -Math.PI) g.yaw += 2 * Math.PI; } this.from = { ...this.v }; this.g = { ...this.g, ...g }; this.t0 = performance.now(); this.ms = ms; if (!ms) this.v = { ...this.g }; }
  input() {
    const P = new Map(); let pinch = 0; const c = this.cv; c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); this.moved = 0; this.touched?.(); });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) { this.hover?.(e); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); this.moved += Math.abs(dx) + Math.abs(dy); this.ms = 0; const g = this.g = { ...this.v };
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) g.d *= pinch / d; pinch = d; } else if (e.shiftKey || e.buttons === 2) { const k = g.d / this.h * .62; g.x -= (dx * Math.cos(g.yaw) + dy * Math.sin(g.yaw)) * k; g.z -= (-dx * Math.sin(g.yaw) + dy * Math.cos(g.yaw)) * k; } else { g.yaw -= dx * .005; g.pitch += dy * .004; } this.clamp(); this.v = { ...this.g }; });
    const up = e => { P.delete(e.pointerId); pinch = 0; if (this.moved < 6 && e.type === 'pointerup') this.click?.(e); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); this.ms = 0; this.g = { ...this.v }; this.g.d *= Math.exp(e.deltaY * .0011); this.clamp(); this.v = { ...this.g }; this.touched?.(); }, { passive: false });
  }
  clamp() { const g = this.g; g.d = Math.min(this.lim.d[1], Math.max(this.lim.d[0], g.d)); g.pitch = Math.min(this.lim.pitch[1], Math.max(this.lim.pitch[0], g.pitch)); }
  sun(h) { // light for an hour of the day, 24 degrees north in spring
    this.hour = h; const a = (h - 6) / 12 * Math.PI, el = Math.sin(a), n = Math.min(1, Math.max(0, (.16 - el) / .26)), low = Math.max(0, 1 - Math.abs(el) / .38) * (el > -.15 ? 1 : 0), day = Math.max(0, Math.min(1, el / .35));
    const s = new T.Vector3(Math.cos(a) * .92, Math.max(.12, el * .95), .42); if (n > .9) s.set(-.4, .75, .35); U.uSun.value.copy(s.normalize()); U.uNight.value = n;
    U.uSunC.value.set(...v3(v3([.72, .68, .60], [1.0, .60, .34], low), [.10, .13, .20], n)); U.uSky.value.set(...v3(v3([.50, .53, .56], [.50, .42, .46], low), [.075, .095, .155], n));
    U.uHaze.value.set(...v3(v3([.905, .885, .84], [.93, .73, .56], low * .85), [.065, .085, .125], n)); this.top.value.set(...v3(v3([.66, .75, .80], [.46, .50, .62], low), [.02, .03, .055], n)); this.day = day;
  }
  frame(scene, shadow) {
    const v = this.v; if (this.ms) { let t = Math.min(1, (performance.now() - this.t0) / this.ms); const e = t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; for (const k in v) v[k] = k === 'd' ? Math.exp(lerp(Math.log(this.from.d), Math.log(this.g.d), e)) * (1 + (this.arc || 0) * Math.sin(Math.PI * e)) : lerp(this.from[k], this.g[k], e); if (t >= 1) this.ms = 0; }
    const c = this.cam, cp = Math.cos(v.pitch); c.position.set(v.x + v.d * cp * Math.sin(v.yaw), v.y + v.d * Math.sin(v.pitch), v.z + v.d * cp * Math.cos(v.yaw)); c.near = v.d * .02; c.far = v.d * 14 + 60; c.lookAt(v.x, v.y, v.z);
    c.setViewOffset(this.w, this.h, -this.shift[0], this.shift[1], this.w, this.h); c.updateMatrixWorld(); U.uEye.value.copy(c.position); U.uFog.value.set(v.d * 2.2 + 20, v.d * 7 + 60);
    if (shadow) { const e = Math.min(1500, Math.max(90, v.d * .8)), s = this.shCam; s.left = s.bottom = -e; s.right = s.top = e; s.near = 1; s.far = 4200; const st = e / 512; s.position.set(Math.round(v.x / st) * st, v.y, Math.round(v.z / st) * st).addScaledVector(U.uSun.value, 2000); s.lookAt(s.position.x - U.uSun.value.x, s.position.y - U.uSun.value.y, s.position.z - U.uSun.value.z); s.updateProjectionMatrix(); s.updateMatrixWorld(); U.uShM.value.copy(s.projectionMatrix).multiply(s.matrixWorldInverse); U.uShOn.value = 1; this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(shadow, s); this.r.setRenderTarget(null); } else U.uShOn.value = 0;
    this.r.clear(); this.r.render(this.sky, c); this.r.render(scene, c); this.place();
  }
  place() { const p = new T.Vector3(); for (const l of this.labels) { p.set(...l.at()).project(this.cam); const on = l.on() && p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; l.el.style.opacity = on ? 1 : 0; l.el.style.pointerEvents = on && l.hit ? 'auto' : 'none'; if (on) l.el.style.transform = `translate(${((p.x * .5 + .5) * this.w).toFixed(1)}px,${((-p.y * .5 + .5) * this.h).toFixed(1)}px) translate(-50%,-100%)`; } }
}
