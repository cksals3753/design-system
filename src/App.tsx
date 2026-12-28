import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { audit, passes } from './audit'
import { Canvas } from './Canvas'
import { commit, redo, start, undo, type History } from './history'
import { ExportDialog } from './ExportDialog'
import { Inspector, type Scope } from './Inspector'
import { sample } from './sample'
import { load } from './storage'
import { affectedBy, createDesign, reduce, type Action, type Design, type TokenId } from './system'
import { neighbor, type Place } from './tree'
import { useAutosave } from './useAutosave'

const initial = createDesign(sample)

type Edit =
  { type: 'undo' } | { type: 'redo' } | { type: 'edit'; action: Action; at: number; single?: boolean }

function groupKey(a: Action): string | undefined {
  if (a.type === 'setToken') return `token:${a.token}`
  if (a.type === 'setOverride') return `own:${a.id}:${a.slot}`
}

function editor(h: History<Design>, e: Edit): History<Design> {
  if (e.type === 'undo') return undo(h)
  if (e.type === 'redo') return redo(h)
  return commit(h, reduce(h.present, e.action), e.at, e.single ? undefined : groupKey(e.action))
}

export function App() {
  const [history, send] = useReducer(editor, null, () => start(load() ?? initial))
  const design = history.present
  const { overrides, root } = design
  const [selected, setSelected] = useState('booking-submit')
  const [scope, setScope] = useState<Scope>('token')
  const [exporting, setExporting] = useState(false)
  const saved = useAutosave(design)
  const [open, setOpen] = useState(true)
  const [aim, setAim] = useState<TokenId | null>(null)

  const affected = useMemo(() => new Set(aim ? affectedBy(root, overrides, aim) : []), [aim, root, overrides])
  const checks = useMemo(() => audit(design), [design])
  // 색을 고르며 끄는 동안에도 걸리는 요소가 그대로면 같은 Set을 써서 다시 렌더링하지 않는다.
  const failing = [...new Set(checks.filter((c) => !passes(c)).map((c) => c.id))].join('\n')
  const issues = useMemo(() => new Set(failing ? failing.split('\n') : []), [failing])
  const select = useCallback((id: string) => {
    setSelected(id)
    setAim(null)
  }, [])
  const dispatch = useCallback((action: Action) => send({ type: 'edit', action, at: Date.now() }), [])
  // 제안 적용은 직전에 고르던 색과 묶지 않고 따로 되돌린다.
  const apply = useCallback(
    (action: Action) => send({ type: 'edit', action, at: Date.now(), single: true }),
    [],
  )
  const move = useCallback((id: string, to: Place) => dispatch({ type: 'move', id, to }), [dispatch])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (exporting) return
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const to = neighbor(root, selected, e.key === 'ArrowUp' ? -1 : 1)
        e.preventDefault()
        if (to) move(selected, to)
        return
      }
      // 색 코드를 고치는 중에는 글자 되돌리기를 브라우저에 맡긴다.
      const typing = e.target instanceof HTMLInputElement && e.target.type === 'text' && !e.target.readOnly
      if (typing || !(e.metaKey || e.ctrlKey) || e.altKey) return
      const key = e.key.toLowerCase()
      if (key !== 'z' && !(key === 'y' && e.ctrlKey)) return
      e.preventDefault()
      send({ type: key === 'y' || e.shiftKey ? 'redo' : 'undo' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [root, selected, move, exporting])

  const toggle = () => {
    setOpen(!open)
    // 패널을 펴면 예시 화면이 줄어드니, 고른 요소가 가려지지 않게 한다.
    requestAnimationFrame(() =>
      document.querySelector('.canvas [data-selected]')?.scrollIntoView({ block: 'nearest' }),
    )
  }

  return (
    <>
      <Canvas
        design={design}
        selected={selected}
        affected={affected}
        issues={issues}
        onSelect={select}
        onMove={move}
      />
      <Inspector
        design={design}
        checks={checks}
        issues={issues}
        selected={selected}
        scope={scope}
        onScope={setScope}
        onSelect={select}
        onAim={setAim}
        dispatch={dispatch}
        onFix={apply}
        saved={saved}
        open={open}
        onToggle={toggle}
        onExport={() => setExporting(true)}
        onReset={design === initial ? null : () => apply({ type: 'reset', to: initial })}
        onUndo={history.past.length ? () => send({ type: 'undo' }) : null}
        onRedo={history.future.length ? () => send({ type: 'redo' }) : null}
      />
      {exporting && <ExportDialog design={design} onClose={() => setExporting(false)} />}
    </>
  )
}
