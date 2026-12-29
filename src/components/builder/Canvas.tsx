import { Element } from '../common/Element'
import { hasDimensions, variablesOf, type Content, type Design, type Mode } from '../../utils/system'
import { find, type Place } from '../../utils/tree'
import { useDrag } from '../../hooks/useDrag'
import { ResizeHandles } from './ResizeHandles'

interface Props {
  design: Design
  mode: Mode
  selected: string
  affected: ReadonlySet<string>
  /** 대비가 부족한 요소 */
  issues: ReadonlySet<string>
  onSelect: (id: string) => void
  onMove: (id: string, to: Place) => void
  onResize: (id: string, content: Content) => void
}

/**
 * 규칙은 CSS 변수로 한 번만 내려보내고 컴포넌트는 변수 이름만 안다.
 * 그래서 규칙이나 모드를 바꿔도 컴포넌트는 다시 렌더링되지 않고 브라우저가 모습만 바꾼다.
 */
export function Canvas({ design, mode, selected, affected, issues, onSelect, onMove, onResize }: Props) {
  const picked = find(design.root, selected)
  const drag = useDrag(design.root, (id, to) => {
    onSelect(id)
    onMove(id, to)
  })
  const pick = (target: EventTarget) => {
    const id = (target as HTMLElement).closest<HTMLElement>('[data-id]')?.dataset.id
    if (id) onSelect(id)
  }
  return (
    <main
      className="canvas"
      style={{ ...variablesOf(design), colorScheme: mode }}
      aria-label="만드는 화면"
      onPointerDown={(e) => {
        // 아래에서 기본 동작을 막으면 입력칸의 포커스가 남으므로 직접 풀어 준다.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        drag.onPointerDown(e)
      }}
      // 끄는 동안 글자가 선택되지 않게 한다.
      onMouseDown={(e) => e.preventDefault()}
      // 안의 버튼이나 체크박스가 반응하기 전에 가로채서, 고르기만 되게 한다.
      onClickCapture={(e) => {
        e.preventDefault()
        e.stopPropagation()
        pick(e.target)
      }}
      onFocus={(e) => pick(e.target)}
    >
      <Element
        node={design.root}
        overrides={design.overrides}
        darkOverrides={design.dark.overrides}
        ownSizes={design.ownSizes}
        selected={selected}
        affected={affected}
        issues={issues}
      />
      {picked && hasDimensions(picked.type) && (
        <ResizeHandles key={picked.id} node={picked} onResize={onResize} />
      )}
      {drag.line && <div className="line" style={drag.line} />}
    </main>
  )
}
