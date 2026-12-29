import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { DIMENSION, dimensionStyle, type Content, type Node } from '../utils/system'

/** 끌어서 정할 때는 4px 단위로 맞춘다. 정확한 값은 숫자로 적는다. */
const STEP = 4

export type Edge = 'right' | 'bottom' | 'corner'

const clamp = (px: number) => Math.min(DIMENSION.max, Math.max(DIMENSION.min, Math.round(px / STEP) * STEP))

/**
 * 가장자리를 끄는 동안에는 DOM의 크기만 직접 바꾸고, 문서는 손을 뗄 때 한 번만 바꾼다.
 */
export function useResize(onResize: (id: string, content: Content) => void) {
  const cancel = useRef<(() => void) | null>(null)
  useEffect(() => () => cancel.current?.(), [])

  return (e: ReactPointerEvent<HTMLElement>, edge: Edge, node: Node, el: HTMLElement) => {
    if (e.button !== 0 || !e.isPrimary || cancel.current) return
    // 같은 자리에서 요소 옮기기가 시작되지 않게 한다.
    e.stopPropagation()
    e.preventDefault()
    const handle = e.currentTarget
    const canvas = handle.closest<HTMLElement>('.canvas')!
    const original = el.style.cssText
    const start = el.getBoundingClientRect()
    const from = { x: e.clientX - start.right, y: e.clientY - start.bottom }
    let next: Content = {}

    const apply = () => {
      el.style.cssText = original
      for (const [name, value] of dimensionStyle({ ...node, ...next }))
        el.style.setProperty(
          name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
          typeof value === 'number' ? `${value}px` : value,
        )
      return el.getBoundingClientRect()
    }
    /** 가운데에 놓인 카드는 양쪽으로 커지므로, 가장자리가 포인터에 닿을 때까지 몇 번 고쳐 맞춘다. */
    const follow = (key: 'width' | 'height', target: number) => {
      const side = key === 'width' ? 'right' : 'bottom'
      let rect = el.getBoundingClientRect()
      for (let i = 0; i < 6; i++) {
        const off = target - rect[side]
        if (Math.abs(off) <= STEP / 2) break
        const px = clamp(rect[key] + off)
        next = { ...next, [key]: px }
        rect = apply()
        // 자리나 내용 때문에 더 바뀌지 않으면 보이는 크기를 값으로 삼는다.
        if (Math.abs(rect[key] - px) > 1) {
          next = { ...next, [key]: Math.min(DIMENSION.max, Math.max(DIMENSION.min, Math.round(rect[key]))) }
          break
        }
      }
    }

    const finish = (keep: boolean) => {
      cancel.current = null
      for (const [type, fn] of listeners) window.removeEventListener(type, fn, true)
      // 문서가 바뀌면 React가 같은 값을 다시 적는다.
      el.style.cssText = original
      delete canvas.dataset.resizing
      if (keep && Object.keys(next).length) onResize(node.id, next)
    }
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      canvas.dataset.resizing = edge
      if (edge !== 'bottom') follow('width', ev.clientX - from.x)
      if (edge !== 'right') follow('height', ev.clientY - from.y)
    }
    const onUp = (ev: PointerEvent) => ev.pointerId === e.pointerId && finish(true)
    const onCancel = (ev: PointerEvent) => ev.pointerId === e.pointerId && finish(false)
    const onKey = (ev: KeyboardEvent) => {
      // 끄는 도중에 실행 취소 같은 단축키로 문서가 바뀌지 않게 한다.
      ev.preventDefault()
      ev.stopPropagation()
      if (ev.key === 'Escape') finish(false)
    }
    const listeners = [
      ['pointermove', onMove],
      ['pointerup', onUp],
      ['pointercancel', onCancel],
      ['keydown', onKey],
    ] as unknown as [string, EventListener][]
    for (const [type, fn] of listeners) window.addEventListener(type, fn, true)
    handle.setPointerCapture(e.pointerId)
    cancel.current = () => finish(false)
  }
}
