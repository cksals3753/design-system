import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Node } from '../utils/system'
import { accepts, find, placeOf, samePlace, type Place } from '../utils/tree'

/** 이만큼 움직이기 전까지는 클릭으로 본다. */
const THRESHOLD = 4
/** 가장자리에 이만큼 가까워지면 화면을 굴린다. */
const EDGE = 48
const SCROLL_SPEED = 12

export interface Line {
  left: number
  top: number
  width: number
  height: number
}

const byId = (canvas: HTMLElement, id: string) =>
  canvas.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)

/**
 * 끄는 동안에는 DOM의 위치만 직접 바꾸고 React 상태는 놓을 자리가 바뀔 때만 고친다.
 * 문서는 손을 뗄 때 한 번만 바뀐다.
 */
export function useDrag(root: Node, onDrop: (id: string, to: Place) => void) {
  const [line, setLine] = useState<Line | null>(null)
  const cancel = useRef<(() => void) | null>(null)
  useEffect(() => () => cancel.current?.(), [])

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !e.isPrimary || cancel.current) return
    const canvas = e.currentTarget
    const target = e.target as Element
    const selected = target.closest<HTMLElement>('[data-selected]')
    // 터치는 화면 넘기기와 겹치므로 이미 선택한 요소만 끈다.
    // 묶음은 빈 곳이 좁아 직접 잡기 어려우니, 선택한 뒤에는 안의 요소를 잡아도 묶음을 끈다.
    const wholeGroup = selected && find(root, selected.dataset.id!)?.type === 'row'
    const el = e.pointerType === 'touch' || wholeGroup ? selected : target.closest<HTMLElement>('[data-id]')
    const id = el?.dataset.id
    const node = id && id !== root.id ? find(root, id) : undefined
    if (!el || !id || !node) return

    const from = { x: e.clientX, y: e.clientY, left: canvas.scrollLeft, top: canvas.scrollTop }
    // 끌려 나간 요소가 스크롤 영역을 늘리므로, 원래 높이까지만 굴린다.
    const maxTop = canvas.scrollHeight - canvas.clientHeight
    const origin = placeOf(root, id)
    let x = from.x
    let y = from.y
    let moving = false
    let frame = 0
    let place: Place | null = null

    const tick = () => {
      const view = canvas.getBoundingClientRect()
      if (y < view.top + EDGE) canvas.scrollTop -= SCROLL_SPEED
      else if (y > view.bottom - EDGE) canvas.scrollTop = Math.min(maxTop, canvas.scrollTop + SCROLL_SPEED)
      const dx = x - from.x + canvas.scrollLeft - from.left
      const dy = y - from.y + canvas.scrollTop - from.top
      el.style.translate = `${dx}px ${dy}px`

      const next = locate(canvas, root, node, el, x, y, dx, dy)
      place = next && !samePlace(next.place, origin) ? next.place : null
      const shown = place && next ? next.line : null
      setLine((old) => (sameLine(old, shown) ? old : shown))
      frame = requestAnimationFrame(tick)
    }

    const finish = (drop: boolean) => {
      cancelAnimationFrame(frame)
      cancel.current = null
      for (const [type, fn] of listeners) window.removeEventListener(type, fn, true)
      el.style.translate = ''
      delete el.dataset.dragging
      delete canvas.dataset.dragging
      setLine(null)
      if (drop && place) onDrop(id, place)
    }

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      x = ev.clientX
      y = ev.clientY
      if (moving || Math.hypot(x - from.x, y - from.y) < THRESHOLD) return
      moving = true
      // 이제부터의 click은 캔버스로 가서 다른 요소가 선택되지 않는다.
      canvas.setPointerCapture(e.pointerId)
      el.dataset.dragging = ''
      canvas.dataset.dragging = ''
      tick()
    }
    const onUp = (ev: PointerEvent) => ev.pointerId === e.pointerId && finish(moving)
    const onCancel = (ev: PointerEvent) => ev.pointerId === e.pointerId && finish(false)
    const onKey = (ev: KeyboardEvent) => {
      if (!moving) return
      // 끄는 도중에 실행 취소 같은 단축키로 문서가 바뀌면 자리가 어긋난다.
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
    cancel.current = () => finish(false)
  }

  return { line, onPointerDown }
}

const sameLine = (a: Line | null, b: Line | null) =>
  a === b ||
  (!!a && !!b && a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height)

/** 포인터 아래에서 이 요소를 받을 수 있는 가장 안쪽 요소와, 그 안에서 끼워 넣을 자리를 찾는다. */
function locate(
  canvas: HTMLElement,
  root: Node,
  node: Node,
  el: HTMLElement,
  x: number,
  y: number,
  dx: number,
  dy: number,
): { place: Place; line: Line } | null {
  let box = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-id]')
  if (!box || !canvas.contains(box)) return null
  let parent = find(root, box.dataset.id!)
  while (parent && !accepts(parent.type, node.type)) {
    box = box.parentElement?.closest<HTMLElement>('[data-id]')
    if (!box) return null
    parent = find(root, box.dataset.id!)
  }
  if (!parent) return null

  const siblings = (parent.children ?? []).filter((c) => c.id !== node.id)
  const rects = siblings.map((c) => byId(canvas, c.id)!.getBoundingClientRect())
  // 끌려 나간 요소도 원래 자리를 차지하고 있어서, 나란히 있던 이웃을 판단할 때는 함께 본다.
  const slots = [...rects]
  if (siblings.length !== parent.children?.length) {
    const r = el.getBoundingClientRect()
    slots.push(new DOMRect(r.x - dx, r.y - dy, r.width, r.height))
  }
  const inline = (r: DOMRect) =>
    parent.type === 'row' || slots.some((s) => s !== r && s.top < r.bottom && r.top < s.bottom)

  let index = rects.findIndex((r) =>
    inline(r) ? y < r.top || (y <= r.bottom && x < r.left + r.width / 2) : y < r.top + r.height / 2,
  )
  if (index < 0) index = rects.length
  return { place: { parent: parent.id, index }, line: lineAt(box, rects, index, inline) }
}

const THICK = 3

function lineAt(box: HTMLElement, rects: DOMRect[], index: number, inline: (r: DOMRect) => boolean): Line {
  const before = rects.at(index)
  const r = before ?? rects.at(-1)
  if (!r) {
    const b = box.getBoundingClientRect()
    return { left: b.left, top: b.top + b.height / 2, width: b.width, height: THICK }
  }
  const style = getComputedStyle(box)
  if (inline(r)) {
    const gap = (parseFloat(style.columnGap) || 0) / 2
    const left = before ? r.left - gap : r.right + gap
    return { left: left - THICK / 2, top: r.top, width: THICK, height: r.height }
  }
  const gap = (parseFloat(style.rowGap) || 0) / 2
  const top = before ? r.top - gap : r.bottom + gap
  return { left: r.left, top: top - THICK / 2, width: r.width, height: THICK }
}
