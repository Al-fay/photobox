import { adjustOf, type FilterId } from "@/lib/photobox/filters";
import type { FaceGeometry, Pt } from "./face";
import type { BeautyParams } from "./params";

export interface EffectInput {
  source: TexImageSource;
  crop?: { x: number; y: number; w: number; h: number };
  outW: number;
  outH: number;
  face: FaceGeometry | null;
  beauty: BeautyParams;
  color: FilterId;
}

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uTex;
uniform sampler2D uMask; // R = kulit, G = bibir, B = pipi (blush)
uniform vec2 uCropO;
uniform vec2 uCropS;
uniform vec2 uPx;
uniform vec2 uMaskStep;
uniform float uAspect;
uniform float uHasFace;
uniform float uSmooth, uBright, uEyes, uSlim, uBlush, uTint, uGlow;
uniform vec2 uEyeL, uEyeR;
uniform float uEyeRad;
uniform vec2 uJawL, uJawR;
uniform float uJawRad;
uniform float uCenterX;
uniform float uSmoothPx;
uniform float uSat, uSepia, uContrast, uLift, uBr;
uniform vec3 uTintColor;

vec3 src(vec2 uv) { return texture(uTex, uCropO + uv * uCropS).rgb; }
float dist(vec2 a, vec2 b) { return length((a - b) * vec2(uAspect, 1.0)); }

vec2 warpUv(vec2 uv) {
  vec2 p = uv;
  if (uHasFace < 0.5) return p;
  if (uEyes > 0.0) {
    float rl = dist(uv, uEyeL) / uEyeRad;
    if (rl < 1.0) p -= (uv - uEyeL) * uEyes * 0.35 * pow(1.0 - rl, 2.0);
    float rr = dist(uv, uEyeR) / uEyeRad;
    if (rr < 1.0) p -= (uv - uEyeR) * uEyes * 0.35 * pow(1.0 - rr, 2.0);
  }
  if (uSlim > 0.0) {
    float s = uSlim * 0.2 * uJawRad / uAspect;
    float jl = dist(uv, uJawL) / uJawRad;
    if (jl < 1.0) p.x -= s * pow(1.0 - jl, 2.0) * sign(uCenterX - uJawL.x);
    float jr = dist(uv, uJawR) / uJawRad;
    if (jr < 1.0) p.x -= s * pow(1.0 - jr, 2.0) * sign(uCenterX - uJawR.x);
  }
  return p;
}

vec3 featherMask(vec2 uv) {
  vec3 s = vec3(0.0);
  for (int x = -1; x <= 1; x++)
    for (int y = -1; y <= 1; y++)
      s += texture(uMask, uv + vec2(float(x), float(y)) * uMaskStep).rgb;
  return s / 9.0;
}

vec3 smoothSkin(vec2 uv, vec3 c0) {
  float sig = mix(0.05, 0.14, uSmooth);
  float inv = 1.0 / (2.0 * sig * sig);
  vec3 acc = c0;
  float ws = 1.0;
  for (int ring = 1; ring <= 3; ring++) {
    float rad = float(ring) / 3.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7853982 + float(ring) * 0.2617994;
      vec2 off = vec2(cos(a), sin(a)) * rad * uSmoothPx * uPx;
      vec3 s = src(uv + off);
      vec3 d = s - c0;
      float w = exp(-rad * rad * 1.6) * exp(-dot(d, d) * inv);
      acc += s * w;
      ws += w;
    }
  }
  return acc / ws;
}

// Soft Dreamy Bloom ala filter Paris Instagram
vec3 dreamyGlow(vec2 uv, vec3 c) {
  vec3 bloom = vec3(0.0);
  float r = max(uSmoothPx * 1.8, 10.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7853982;
    bloom += src(uv + vec2(cos(a), sin(a)) * r * uPx);
    bloom += src(uv + vec2(cos(a + 0.39), sin(a + 0.39)) * r * 0.5 * uPx);
  }
  bloom /= 16.0;
  // Screen blend lembut + sedikit warm tone
  vec3 screened = 1.0 - (1.0 - c) * (1.0 - bloom * vec3(1.03, 1.0, 0.98));
  return mix(c, screened, uGlow * 0.42);
}

vec3 brighten(vec3 c, float k) {
  c = pow(max(c, vec3(0.0)), vec3(1.0 - 0.22 * k));
  return c + vec3(0.022, 0.014, 0.008) * k;
}

vec3 adjust(vec3 c) {
  if (uSat != 1.0) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = vec3(l) + (c - vec3(l)) * uSat; }
  if (uSepia > 0.0) {
    vec3 s = vec3(dot(c, vec3(0.393, 0.769, 0.189)), dot(c, vec3(0.349, 0.686, 0.168)), dot(c, vec3(0.272, 0.534, 0.131)));
    c += (s - c) * uSepia;
  }
  if (uContrast != 1.0) c = (c - 0.50196) * uContrast + 0.50196;
  if (uLift > 0.0) c = uLift + c * (1.0 - uLift);
  return clamp(c * uTintColor + uBr, 0.0, 1.0);
}

void main() {
  vec2 uv = warpUv(vUv);
  vec3 c = src(uv);

  if (uHasFace > 0.5) {
    vec3 m = featherMask(uv); // m.r = kulit, m.g = bibir, m.b = pipi
    if (m.r > 0.002) {
      if (uSmooth > 0.0) {
        vec3 b = smoothSkin(uv, c);
        c = mix(c, mix(b, c, 0.12), m.r * uSmooth);
      }
      if (uBright > 0.0) {
        c = mix(c, brighten(c, uBright), m.r);
      }
    }
    // Blush on (rona pipi peach-pink dengan multiply blend)
    if (uBlush > 0.0 && m.b > 0.002) {
      vec3 blushColor = vec3(0.98, 0.56, 0.62);
      vec3 blushed = mix(c, c * blushColor, m.b * uBlush * 0.45);
      c = mix(c, blushed, m.r); // batasi agar blush tidak keluar dari area kulit wajah
    }
    // Lip tint alami
    if (uTint > 0.0 && m.g > 0.002) {
      vec3 lipColor = vec3(0.92, 0.36, 0.46);
      c = mix(c, c * lipColor, m.g * uTint * 0.48);
    }
  }

  // Dreamy glow diterapkan ke seluruh foto agar pencahayaan menyatu seperti filter IG
  if (uGlow > 0.0) {
    c = dreamyGlow(uv, c);
  }

  outColor = vec4(adjust(c), 1.0);
}`;

const MASK_W = 256;

export class GpuEffects {
  readonly canvas: HTMLCanvasElement;
  private lost = false;
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: WebGLProgram;
  private readonly u = new Map<string, WebGLUniformLocation | null>();
  private readonly srcTex: WebGLTexture;
  private readonly maskTex: WebGLTexture;
  private readonly blankTex: WebGLTexture;
  private readonly maskCanvas = document.createElement("canvas");

  static create(
    opts: { preserveDrawingBuffer?: boolean } = {},
  ): GpuEffects | null {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: !!opts.preserveDrawingBuffer,
    });
    if (!gl) return null;
    try {
      return new GpuEffects(canvas, gl);
    } catch {
      return null;
    }
  }

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.canvas = canvas;
    this.gl = gl;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.lost = true;
    });
    this.prog = this.link(VERT, FRAG);
    gl.useProgram(this.prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(this.prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.srcTex = this.texture();
    this.maskTex = this.texture();
    this.blankTex = this.texture();
    gl.bindTexture(gl.TEXTURE_2D, this.blankTex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 255]),
    );
    gl.uniform1i(this.loc("uTex"), 0);
    gl.uniform1i(this.loc("uMask"), 1);
  }

  get isLost() {
    return this.lost || this.gl.isContextLost();
  }

  private link(vs: string, fs: string) {
    const gl = this.gl;
    const compile = (type: number, code: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(s) ?? "shader gagal");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(p) ?? "link gagal");
    return p;
  }

  private texture() {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  private loc(name: string) {
    if (!this.u.has(name))
      this.u.set(name, this.gl.getUniformLocation(this.prog, name));
    return this.u.get(name)!;
  }

  private drawMask(g: FaceGeometry, outAspect: number) {
    const W = MASK_W;
    const H = Math.max(8, Math.round(W / outAspect));
    const c = this.maskCanvas;
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    const ctx = c.getContext("2d")!;
    const path = (pts: Pt[]) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) =>
        i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H),
      );
      ctx.closePath();
    };
    const lw = Math.max(2, g.faceW * H * 0.045);

    // 1. Channel R (#ff0000): Masker kulit wajah
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ff0000";
    path(g.oval);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.strokeStyle = "#000";
    ctx.lineJoin = "round";
    ctx.lineWidth = lw * 1.6;
    path(g.oval);
    ctx.stroke();
    ctx.lineWidth = lw;
    for (const h of g.holes) {
      path(h);
      ctx.fill();
      ctx.stroke();
    }

    // 2. Channel G (#00ff00): Masker bibir (outer minus inner)
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "#00ff00";
    ctx.beginPath();
    g.lipsOuter.forEach(([x, y], i) =>
      i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H),
    );
    ctx.closePath();
    g.lipsInner.forEach(([x, y], i) =>
      i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H),
    );
    ctx.closePath();
    ctx.fill("evenodd");

    // 3. Channel B (#0000ff): Masker blush on pipi kiri & kanan
    const radPx = Math.max(4, g.cheekRad * H);
    for (const [cx, cy] of [g.cheekL, g.cheekR]) {
      const grad = ctx.createRadialGradient(
        cx * W,
        cy * H,
        0,
        cx * W,
        cy * H,
        radPx,
      );
      grad.addColorStop(0, "rgba(0, 0, 255, 1)");
      grad.addColorStop(0.55, "rgba(0, 0, 255, 0.45)");
      grad.addColorStop(1, "rgba(0, 0, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx * W, cy * H, radPx, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalCompositeOperation = "source-over";
    return { W, H };
  }

  render(i: EffectInput): boolean {
    if (this.isLost) return false;
    const gl = this.gl;
    const { canvas } = this;
    if (canvas.width !== i.outW || canvas.height !== i.outH) {
      canvas.width = i.outW;
      canvas.height = i.outH;
    }
    gl.viewport(0, 0, i.outW, i.outH);
    gl.useProgram(this.prog);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      i.source,
    );

    const aspect = i.outW / i.outH;
    const f = i.face;
    const useFace = !!f;
    gl.activeTexture(gl.TEXTURE1);
    if (f) {
      const { W, H } = this.drawMask(f, aspect);
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        this.maskCanvas,
      );
      gl.uniform2f(this.loc("uMaskStep"), 2.5 / W, 2.5 / H);
    } else {
      gl.bindTexture(gl.TEXTURE_2D, this.blankTex);
      gl.uniform2f(this.loc("uMaskStep"), 0, 0);
    }

    const crop = i.crop ?? { x: 0, y: 0, w: 1, h: 1 };
    gl.uniform2f(this.loc("uCropO"), crop.x, crop.y);
    gl.uniform2f(this.loc("uCropS"), crop.w, crop.h);
    gl.uniform2f(this.loc("uPx"), 1 / i.outW, 1 / i.outH);
    gl.uniform1f(this.loc("uAspect"), aspect);
    gl.uniform1f(this.loc("uHasFace"), useFace ? 1 : 0);
    gl.uniform1f(this.loc("uSmooth"), i.beauty.smooth);
    gl.uniform1f(this.loc("uBright"), i.beauty.bright);
    gl.uniform1f(this.loc("uEyes"), i.beauty.eyes);
    gl.uniform1f(this.loc("uSlim"), i.beauty.slim);
    gl.uniform1f(this.loc("uBlush"), i.beauty.blush);
    gl.uniform1f(this.loc("uTint"), i.beauty.tint);
    gl.uniform1f(this.loc("uGlow"), i.beauty.glow);

    if (f) {
      gl.uniform2f(this.loc("uEyeL"), f.eyeL[0], f.eyeL[1]);
      gl.uniform2f(this.loc("uEyeR"), f.eyeR[0], f.eyeR[1]);
      gl.uniform1f(this.loc("uEyeRad"), Math.max(f.eyeRad, 1e-3));
      gl.uniform2f(this.loc("uJawL"), f.jawL[0], f.jawL[1]);
      gl.uniform2f(this.loc("uJawR"), f.jawR[0], f.jawR[1]);
      gl.uniform1f(this.loc("uJawRad"), Math.max(f.jawRad, 1e-3));
      gl.uniform1f(this.loc("uCenterX"), f.centerX);
      gl.uniform1f(this.loc("uSmoothPx"), f.faceW * i.outH * 0.022);
    }
    const a = adjustOf(i.color);
    gl.uniform1f(this.loc("uSat"), a.saturation);
    gl.uniform1f(this.loc("uSepia"), a.sepia);
    gl.uniform1f(this.loc("uContrast"), a.contrast);
    gl.uniform1f(this.loc("uLift"), a.lift / 255);
    gl.uniform1f(this.loc("uBr"), a.brightness / 255);
    gl.uniform3f(this.loc("uTintColor"), a.tint[0], a.tint[1], a.tint[2]);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }
}
