import { useState } from 'react'
import { CATALOG, GROUPS } from '../../data/catalog'
import { COMPONENTS, type ComponentType } from '../../utils/system'

/** 종류를 고르고 그 안의 요소를 누른다. 요소를 넣을 때와 하나씩 써 볼 때 함께 쓴다. */
export function Palette<T extends ComponentType>({
  types,
  label,
  current,
  onPick,
}: {
  types: T[]
  label: string
  /** 써 보고 있는 요소. 없으면 누를 때마다 화면에 넣는 목록이다. */
  current?: T
  onPick: (type: T) => void
}) {
  const [group, setGroup] = useState(current ? CATALOG[current].group : GROUPS[0])
  const groups = GROUPS.filter((g) => types.some((t) => CATALOG[t].group === g))
  return (
    <div className="palette">
      <div className="groups" role="group" aria-label="요소 종류">
        {groups.map((g) => (
          <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)}>
            {g}
          </button>
        ))}
      </div>
      <div className="picker" key={group} role="group" aria-label={label}>
        {types
          .filter((type) => CATALOG[type].group === group)
          .map((type) => (
            <button
              key={type}
              type="button"
              className="plain"
              aria-pressed={current && type === current}
              title={current ? undefined : '고른 요소 바로 뒤에 들어가요'}
              onClick={() => onPick(type)}
            >
              {!current && <span aria-hidden="true">+ </span>}
              {COMPONENTS[type].name}
            </button>
          ))}
      </div>
    </div>
  )
}
