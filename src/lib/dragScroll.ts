import { useCallback } from 'react'

/** How far the mouse has to move before a press turns into a drag (so plain clicks still work). */
const THRESHOLD = 6

/**
 * Lets a mouse scroll a horizontal row: press and drag it sideways, or use the wheel.
 * Desktops have no sideways scrolling without a touchpad, and these rows hide their scrollbar.
 * Touch and pen are left alone: they already scroll natively.
 * Returns a ref callback for the scrolling element.
 */
export function useDragScroll<T extends HTMLElement>() {
  return useCallback((el: T | null) => {
    if (!el) return
    const scrollable = () => el.scrollWidth > el.clientWidth + 1
    let startX = 0
    let startLeft = 0
    let pointer: number | null = null
    let dragging = false
    let justDragged = false

    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !scrollable()) return
      pointer = e.pointerId
      startX = e.clientX
      startLeft = el.scrollLeft
      dragging = false
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return
      const dx = e.clientX - startX
      if (!dragging) {
        if (Math.abs(dx) < THRESHOLD) return
        dragging = true
        el.setPointerCapture(e.pointerId)
        el.dataset.dragging = ''
      }
      el.scrollLeft = startLeft - dx
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return
      pointer = null
      if (!dragging) return
      dragging = false
      delete el.dataset.dragging
      // The click that ends a drag must not pick whatever is under the mouse.
      justDragged = true
      setTimeout(() => (justDragged = false), 0)
    }
    const click = (e: MouseEvent) => {
      if (!justDragged) return
      e.preventDefault()
      e.stopPropagation()
      justDragged = false
    }
    const wheel = (e: WheelEvent) => {
      // A plain mouse wheel scrolls the row sideways; at either end the page scrolls as usual.
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || !scrollable()) return
      const max = el.scrollWidth - el.clientWidth
      if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1)) return
      e.preventDefault()
      el.scrollLeft += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
    }
    const noNativeDrag = (e: DragEvent) => e.preventDefault()

    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('click', click, true)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('dragstart', noNativeDrag)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('click', click, true)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('dragstart', noNativeDrag)
    }
  }, [])
}
