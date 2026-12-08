export function fileName(createdAt = Date.now()) {
  const d = new Date(createdAt)
  const p = (n: number) => String(n).padStart(2, '0')
  return `mochi-booth-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png`
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function canShareFiles(blob: Blob, name: string) {
  const file = new File([blob], name, { type: blob.type })
  return !!navigator.canShare?.({ files: [file] })
}

/** Opens the native share sheet; falls back to a download. Returns false if the user cancelled. */
export async function share(blob: Blob, name: string): Promise<boolean> {
  const file = new File([blob], name, { type: blob.type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Mochi Booth' })
      return true
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return false
    }
  }
  download(blob, name)
  return true
}
