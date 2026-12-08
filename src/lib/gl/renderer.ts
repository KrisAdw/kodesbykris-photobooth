import { COMMON } from './common'
import { cropRect, type PhotoCrop } from '../crop'

/**
 * Small WebGL1 filter engine. One fragment shader per filter, compiled lazily.
 * The same renderer draws the live camera preview, the picker thumbnails and
 * the final export, so what you see is exactly what you get.
 */

export type Source = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | ImageBitmap

export type DrawOptions = {
  width: number
  height: number
  /** 0..1 */
  strength?: number
  mirror?: boolean
  /** seconds; animated filters use it in the live preview */
  time?: number
  seed?: number
  /** how the photo is framed (move / zoom / flip); default is the centred cover crop */
  crop?: PhotoCrop | null
}

const VERTEX = /* glsl */ `
attribute vec2 a_pos;
varying vec2 v_pos;
void main() {
  // top-left = (0,0), matching how images are laid out
  v_pos = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const wrap = (body: string) => /* glsl */ `${COMMON}
${body}
void main() {
  vec3 orig = tex(v_pos);
  vec3 f = clamp(effect(v_pos), 0.0, 1.0);
  gl_FragColor = vec4(mix(orig, f, u_strength), 1.0);
}
`

export const sourceSize = (s: Source) =>
  s instanceof HTMLVideoElement
    ? { w: s.videoWidth, h: s.videoHeight }
    : s instanceof HTMLImageElement
      ? { w: s.naturalWidth, h: s.naturalHeight }
      : { w: s.width, h: s.height }

type Program = { prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
const UNIFORMS = ['u_img', 'u_res', 'u_crop', 'u_mirror', 'u_strength', 'u_time', 'u_seed']

export class FilterRenderer {
  readonly canvas: HTMLCanvasElement
  private gl: WebGLRenderingContext
  private programs = new Map<string, Program | null>()
  private texture: WebGLTexture
  private getShader: (id: string) => string

  constructor(canvas: HTMLCanvasElement, getShader: (id: string) => string) {
    this.canvas = canvas
    this.getShader = getShader
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false })
    if (!gl) throw new Error('WebGL is not available')
    this.gl = gl

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

    this.texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  }

  get lost() {
    return this.gl.isContextLost()
  }

  private compile(type: number, src: string) {
    const gl = this.gl
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Shader compile failed:', gl.getShaderInfoLog(sh))
      gl.deleteShader(sh)
      return null
    }
    return sh
  }

  private program(id: string): Program | null {
    if (this.programs.has(id)) return this.programs.get(id)!
    const gl = this.gl
    const vs = this.compile(gl.VERTEX_SHADER, VERTEX)
    const fs = this.compile(gl.FRAGMENT_SHADER, wrap(this.getShader(id)))
    let result: Program | null = null
    if (vs && fs) {
      const prog = gl.createProgram()!
      gl.attachShader(prog, vs)
      gl.attachShader(prog, fs)
      gl.bindAttribLocation(prog, 0, 'a_pos')
      gl.linkProgram(prog)
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        result = { prog, u: Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(prog, n)])) }
      } else console.error('Shader link failed:', gl.getProgramInfoLog(prog))
    }
    this.programs.set(id, result)
    return result
  }

  /** Draws `source` cover-cropped into a width×height canvas with the filter applied. */
  draw(source: Source, filterId: string, o: DrawOptions) {
    const gl = this.gl
    const { w: sw, h: sh } = sourceSize(source)
    if (!sw || !sh) return false
    const p = this.program(filterId) ?? this.program('original')
    if (!p) return false

    if (this.canvas.width !== o.width || this.canvas.height !== o.height) {
      this.canvas.width = o.width
      this.canvas.height = o.height
    }
    gl.viewport(0, 0, o.width, o.height)

    gl.bindTexture(gl.TEXTURE_2D, this.texture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)

    // the part of the source that fills the output's aspect ratio, moved and zoomed by the crop
    const crop = cropRect(sw / sh, o.width / o.height, o.crop)
    const flip = !!o.mirror !== !!o.crop?.flip

    gl.useProgram(p.prog)
    gl.uniform1i(p.u.u_img, 0)
    gl.uniform2f(p.u.u_res, o.width, o.height)
    gl.uniform4f(p.u.u_crop, crop[0], crop[1], crop[2], crop[3])
    gl.uniform1f(p.u.u_mirror, flip ? 1 : 0)
    gl.uniform1f(p.u.u_strength, o.strength ?? 1)
    gl.uniform1f(p.u.u_time, o.time ?? 0)
    gl.uniform1f(p.u.u_seed, o.seed ?? 0)

    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    return true
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

let support: boolean | null = null
export function webglSupported() {
  if (support === null) {
    try {
      support = !!document.createElement('canvas').getContext('webgl')
    } catch {
      support = false
    }
  }
  return support
}
