import { fitCanvas, type View } from "./shared";

// A small perspective-correct textured mesh renderer shared by the foil and the book jackets.
// Each vertex stores screen x/y in CSS pixels, lens distance, uv, diffuse, reflection, foil and alpha.
export type Vertex = [number, number, number, number, number, number, number, number, number];
export interface Renderer {
  readonly accelerated: boolean;
  resize(view: View): void;
  texture(sheet: HTMLCanvasElement): void;
  begin(): void;
  quad(a: Vertex, b: Vertex, c: Vertex, d: Vertex): void;
  end(): void;
}
const vertex = `
precision highp float;
attribute vec3 aPosition;
attribute vec2 aUV;
attribute vec4 aFilm;
uniform vec2 screen;
varying vec2 uv;
varying vec4 light;
void main() {
  float z = aPosition.z;
  vec2 p = (aPosition.xy / screen * 2.0 - 1.0) * vec2(1.0,-1.0);
  gl_Position = vec4(p*z, z*1.18 - 0.72, z);
  uv=aUV;
  light=aFilm;
}
`;
const fragment = `
precision highp float;
uniform sampler2D atlas;
varying vec2 uv;
varying vec4 light;
void main() {
  vec4 texel=texture2D(atlas,uv);
  float opacity=texel.a * light.a;
  if (opacity < 0.005) discard;
  vec3 dye = texel.rgb * light.r;
  vec3 prism=.50+.50*cos(uv.y*79.0+uv.x*48.0+light.g*13.0+vec3(1.4,0.0,3.56));
  vec3 silver = mix(dye,vec3(.95,.98,1.0),light.g);
  vec3 col = mix(silver,prism*.92+vec3(.15,.2,.28),light.b);
  gl_FragColor=vec4(col,opacity);
}
`;
export function renderer(canvas: HTMLCanvasElement, refresh: () => void): Renderer {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    depth: true,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
  });
  if (!gl) return flatRaster(canvas);
  let buffer: WebGLBuffer | null = null;
  let bitmap: HTMLCanvasElement | undefined;
  let program: WebGLProgram;
  let screen: WebGLUniformLocation | null;
  let count = 0,
    w = 1,
    h = 1;
  const stride = 9;
  let stream = new Float32Array(6 * stride * 2600);
  function init(gl: WebGLRenderingContext) {
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
      gl.attachShader(p, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    program = p;
    gl.useProgram(p);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const format = (name: string, n: number, offset: number) => {
      const attr = gl.getAttribLocation(p, name);
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr, n, gl.FLOAT, false, stride * 4, offset * 4);
    };
    format("aPosition", 3, 0);
    format("aUV", 2, 3);
    format("aFilm", 4, 5);
    screen = gl.getUniformLocation(p, "screen");
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(p, "atlas"), 0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }
  function texture(sheet: HTMLCanvasElement) {
    bitmap = sheet;
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, sheet);
    if ((sheet.width & (sheet.width - 1)) === 0 && (sheet.height & (sheet.height - 1)) === 0) {
      gl!.generateMipmap(gl!.TEXTURE_2D);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    }
  }
  init(gl);
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => {
    init(gl);
    if (bitmap) texture(bitmap);
    refresh();
  });
  return {
    accelerated: true,
    resize(v) {
      w = v.w;
      h = v.h;
      fitCanvas(canvas, w, h, Math.min(v.dpr, 2500 / w, 2300 / h));
    },
    texture,
    begin() {
      count = 0;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    },
    quad(a, b, c, d) {
      if (count + stride * 6 > stream.length) {
        const larger = new Float32Array(stream.length * 2);
        larger.set(stream);
        stream = larger;
      }
      for (const vert of [a, b, c, a, c, d]) {
        stream.set(vert, count);
        count += stride;
      }
    },
    end() {
      if (!count || !bitmap || gl.isContextLost()) return;
      gl.useProgram(program);
      gl.uniform2f(screen, w, h);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, stream.subarray(0, count), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, count / stride);
    },
  };
}

// No WebGL or blocked hardware acceleration: paint the same geometry back to front.
function flatRaster(canvas: HTMLCanvasElement): Renderer {
  const g = canvas.getContext("2d")!;
  let k = 1,
    bitmap: HTMLCanvasElement;
  const panels: { depth: number; points: Vertex[] }[] = [];
  function triangle(a: Vertex, b: Vertex, c: Vertex, opacity: number) {
    const w = bitmap.width,
      h = bitmap.height;
    const u0 = a[3] * w,
      v0 = a[4] * h,
      u1 = b[3] * w - u0,
      v1 = b[4] * h - v0,
      u2 = c[3] * w - u0,
      v2 = c[4] * h - v0;
    const det = u1 * v2 - u2 * v1;
    if (Math.abs(det) < 0.0001) return;
    const x1 = b[0] - a[0],
      y1 = b[1] - a[1],
      x2 = c[0] - a[0],
      y2 = c[1] - a[1];
    const ax = (x1 * v2 - x2 * v1) / det,
      ay = (y1 * v2 - y2 * v1) / det;
    const bx = (x2 * u1 - x1 * u2) / det,
      by = (y2 * u1 - y1 * u2) / det;
    const midX = (a[0] + b[0] + c[0]) / 3,
      midY = (a[1] + b[1] + c[1]) / 3;
    g.save();
    g.globalAlpha = opacity;
    g.beginPath();
    for (const [x, y] of [a, b, c]) {
      const inset = 0.9 / Math.max(1, Math.hypot(x - midX, y - midY));
      g.lineTo(x + (x - midX) * inset, y + (y - midY) * inset);
    }
    g.closePath();
    g.clip();
    g.transform(ax, ay, bx, by, a[0] - ax * u0 - bx * v0, a[1] - ay * u0 - by * v0);
    const left = Math.min(u0, u0 + u1, u0 + u2) - 2,
      top = Math.min(v0, v0 + v1, v0 + v2) - 2;
    const width = Math.abs(u1 || u2) + 4,
      height = Math.abs(v1 || v2) + 4;
    g.drawImage(bitmap, left, top, width, height, left, top, width, height);
    g.restore();
  }
  return {
    accelerated: false,
    resize(v) {
      k = Math.min(v.dpr, 1.4, 2000 / v.w);
      fitCanvas(canvas, v.w, v.h, k);
    },
    texture(image) {
      bitmap = image;
    },
    begin() {
      panels.length = 0;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, canvas.width / k, canvas.height / k);
    },
    quad(a, b, c, d) {
      panels.push({ depth: a[2] + b[2] + c[2] + d[2], points: [a, b, c, d] });
    },
    end() {
      if (!bitmap) return;
      panels.sort((a, b) => b.depth - a.depth);
      for (const {
        points: [a, b, c, d],
      } of panels) {
        const opacity = (a[8] + b[8] + c[8] + d[8]) * 0.25;
        if (opacity < 0.004) continue;
        triangle(a, b, c, opacity);
        triangle(a, c, d, opacity);
      }
    },
  };
}
