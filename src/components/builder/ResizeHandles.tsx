import { useEffect, useLayoutEffect, useRef } from 'react'
import { useResize, type Edge } from '../../hooks/useResize'
import type { Content, Node } from '../../utils/system'

const EDGES: Edge[] = ['right', 'bottom', 'corner']

/** 고른 요소의 오른쪽과 아래 가장자리에 붙는 손잡이. 숫자 칸으로도 같은 일을 할 수 있다. */
export function ResizeHandles({
  node,
  onResize,
}: {
  node: Node
  onResize: (id: string, content: Content) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const size = useRef<HTMLSpanElement>(null)
  const resize = useResize(onResize)

  const target = () =>
    box.current!.parentElement!.querySelector<HTMLElement>(`[data-id="${CSS.escape(node.id)}"]`)
  const fit = () => {
    const el = target()
    if (!box.current || !el) return
    const canvas = box.current.parentElement!
    const [view, r] = [canvas.getBoundingClientRect(), el.getBoundingClientRect()]
    Object.assign(box.current.style, {
      left: `${r.left - view.left + canvas.scrollLeft}px`,
      top: `${r.top - view.top + canvas.scrollTop}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
    })
    size.current!.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`
  }
  // 내용이나 규칙이 바뀌면 자리가 달라지므로 그릴 때마다 다시 맞춘다.
  useLayoutEffect(fit)
  // 창 크기가 바뀌거나 끌어서 크기를 바꾸는 동안에도 따라간다.
  useEffect(() => {
    const observer = new ResizeObserver(fit)
    observer.observe(box.current!.parentElement!)
    const el = target()
    if (el) observer.observe(el)
    return () => observer.disconnect()
  })

  return (
    <div ref={box} className="handles" aria-hidden="true">
      {EDGES.map((edge) => (
        <i
          key={edge}
          data-edge={edge}
          onPointerDown={(e) => {
            const el = target()
            if (el) resize(e, edge, node, el)
          }}
        />
      ))}
      <span ref={size} />
    </div>
  )
}
