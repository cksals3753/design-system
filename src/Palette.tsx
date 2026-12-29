import { PALETTE, type PaletteType } from './specimen'
import { COMPONENTS } from './system'

const TYPES = Object.keys(PALETTE) as PaletteType[]

export function Palette({ onAdd }: { onAdd: (type: PaletteType) => void }) {
  return (
    <div className="picker" role="group" aria-label="화면에 추가할 요소">
      {TYPES.map((type) => (
        <button
          key={type}
          type="button"
          className="plain"
          title="고른 요소 바로 뒤에 들어가요"
          onClick={() => onAdd(type)}
        >
          <span aria-hidden="true">+ </span>
          {COMPONENTS[type].name}
        </button>
      ))}
    </div>
  )
}
