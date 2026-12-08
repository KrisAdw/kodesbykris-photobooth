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

/** Grabs the whole current video frame, optionally mirrored. It is framed per slot later (see `lib/crop.ts`). */
export function captureFrame(video: HTMLVideoElement, mirror: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = video.videoWidth
  c.height = video.videoHeight
  const ctx = c.getContext('2d')!
  if (mirror) {
    ctx.translate(c.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, 0, 0)
  return c
}

/** Loads an uploaded image file into a canvas, whole (it is framed per slot later, see `lib/crop.ts`). */
export async function fileToCanvas(file: File): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 2560 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return c
}
