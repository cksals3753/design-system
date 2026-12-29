import type { Dispatch } from 'react'
import { COMPONENTS, type Action, type Design } from '../../utils/system'
import { find, neighbor, placeOf } from '../../utils/tree'

/** 끌기 어려운 사람도 같은 일을 할 수 있게 한 자리씩 옮기는 버튼 */
export function Order({ design, id, dispatch }: { design: Design; id: string; dispatch: Dispatch<Action> }) {
  const place = placeOf(design.root, id)!
  const parent = find(design.root, place.parent)!
  const button = (step: 1 | -1, label: string, key: string) => {
    const to = neighbor(design.root, id, step)
    return (
      <button
        type="button"
        className="box"
        title={`${label} (${key})`}
        disabled={!to}
        onClick={() => to && dispatch({ type: 'move', id, to })}
      >
        {label}
      </button>
    )
  }
  return (
    <div className="order">
      <p role="status">
        {COMPONENTS[parent.type].name} 안 {parent.children!.length}개 중 {place.index + 1}번째
      </p>
      {button(-1, '앞으로', 'Alt+↑')}
      {button(1, '뒤로', 'Alt+↓')}
    </div>
  )
}
