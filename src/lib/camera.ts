export type Facing = 'user' | 'environment'

export type CameraErrorKind = 'denied' | 'missing' | 'insecure' | 'other'

export class CameraError extends Error {
  kind: CameraErrorKind
  constructor(message: string, kind: CameraErrorKind) {
    super(message)
    this.kind = kind
  }
}

export async function openCamera(facing: Facing): Promise<MediaStream> {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
    throw new CameraError('The camera needs a secure (https) connection.', 'insecure')
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } },
    })
  } catch (e) {
    const name = (e as DOMException)?.name
    if (name === 'NotAllowedError' || name === 'SecurityError') throw new CameraError('Camera permission was denied.', 'denied')
    if (name === 'NotFoundError' || name === 'OverconstrainedError')
      throw new CameraError('No camera was found on this device.', 'missing')
    throw new CameraError('The camera could not be started.', 'other')
  }
}

export function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((t) => t.stop())
}

/** Grabs the current video frame, cropped to `aspect` (w/h), optionally mirrored. */
export function captureFrame(video: HTMLVideoElement, aspect: number, mirror: boolean): HTMLCanvasElement {
  const vw = video.videoWidth
  const vh = video.videoHeight
  let sw = vw
  let sh = vw / aspect
  if (sh > vh) {
    sh = vh
    sw = vh * aspect
  }
  const c = document.createElement('canvas')
  c.width = Math.round(sw)
  c.height = Math.round(sh)
  const ctx = c.getContext('2d')!
  if (mirror) {
    ctx.translate(c.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, c.width, c.height)
  return c
}

/** Loads an uploaded image file into a canvas, cropped to `aspect`. */
export async function fileToCanvas(file: File, aspect: number): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file)
  let sw = bmp.width
  let sh = bmp.width / aspect
  if (sh > bmp.height) {
    sh = bmp.height
    sw = bmp.height * aspect
  }
  const scale = Math.min(1, 2000 / Math.max(sw, sh))
  const c = document.createElement('canvas')
  c.width = Math.round(sw * scale)
  c.height = Math.round(sh * scale)
  c.getContext('2d')!.drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, c.width, c.height)
  bmp.close()
  return c
}
