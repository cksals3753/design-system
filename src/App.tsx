import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { audit, passes } from './audit'
import { Bench, BenchSettings } from './Bench'
import { Canvas } from './Canvas'
import { commit, redo, start, undo, type History } from './history'
import { ExportDialog } from './ExportDialog'
import { Inspector, type Scope } from './Inspector'
import { Panel } from './Panel'
import { sample } from './sample'
import { SPECIMENS, toNode, type Setting, type SpecimenType } from './specimen'
import { load } from './storage'
import {
  affectedBy,
  COMPONENTS,
  createDesign,
  reduce,
  type Action,
  type Design,
  type TokenId,
} from './system'
import { find, neighbor, type Place } from './tree'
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
  const [bench, setBench] = useState(false)
  const [picked, setPicked] = useState<SpecimenType>('primaryButton')
  const [settings, setSettings] = useState<Record<SpecimenType, Setting>>(SPECIMENS)
  const specimen = useMemo(() => toNode(picked, settings[picked]), [picked, settings])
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
      if (!bench && e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const to = neighbor(root, selected, e.key === 'ArrowUp' ? -1 : 1)
        e.preventDefault()
        if (to) move(selected, to)
        return
      }
      // 글자를 고치는 중에는 글자 되돌리기를 브라우저에 맡긴다.
      const typing =
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLInputElement && e.target.type === 'text' && !e.target.readOnly)
      if (typing || !(e.metaKey || e.ctrlKey) || e.altKey) return
      const key = e.key.toLowerCase()
      if (key !== 'z' && !(key === 'y' && e.ctrlKey)) return
      e.preventDefault()
      send({ type: key === 'y' || e.shiftKey ? 'redo' : 'undo' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [root, selected, move, exporting, bench])

  const toggle = () => {
    setOpen(!open)
    // 패널을 펴면 예시 화면이 줄어드니, 고른 요소가 가려지지 않게 한다.
    requestAnimationFrame(() =>
      document.querySelector('.canvas [data-selected]')?.scrollIntoView({ block: 'nearest' }),
    )
  }

  return (
    <>
      <div className="workspace">
        <nav className="modes" aria-label="보기">
          <button type="button" aria-pressed={!bench} onClick={() => setBench(false)}>
            예시 화면
          </button>
          <button type="button" aria-pressed={bench} onClick={() => setBench(true)}>
            요소 하나씩
          </button>
        </nav>
        {bench ? (
          <Bench node={specimen} tokens={design.tokens} onPick={setPicked} />
        ) : (
          <Canvas
            design={design}
            selected={selected}
            affected={affected}
            issues={issues}
            onSelect={select}
            onMove={move}
          />
        )}
      </div>
      <Panel
        title={COMPONENTS[bench ? picked : find(root, selected)!.type].name}
        issues={issues.size}
        open={open}
        onToggle={toggle}
        saved={saved}
        onExport={() => setExporting(true)}
        onReset={design === initial ? null : () => apply({ type: 'reset', to: initial })}
        onUndo={history.past.length ? () => send({ type: 'undo' }) : null}
        onRedo={history.future.length ? () => send({ type: 'redo' }) : null}
      >
        {bench ? (
          <BenchSettings
            design={design}
            node={specimen}
            setting={settings[picked]}
            onSetting={(next) => setSettings({ ...settings, [picked]: next })}
            dispatch={dispatch}
            onFix={apply}
          />
        ) : (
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
          />
        )}
      </Panel>
      {exporting && <ExportDialog design={design} onClose={() => setExporting(false)} />}
    </>
  )
}
