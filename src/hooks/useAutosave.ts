import { useEffect, useRef, useState } from 'react'
import { save } from '../utils/storage'
import type { Design } from '../utils/system'

const DELAY = 300

/** 색을 끄는 동안 매번 쓰지 않도록 잠깐 모았다가 저장한다. 저장에 실패하면 false */
export function useAutosave(design: Design): boolean {
  const [ok, setOk] = useState(true)
  const saved = useRef(design)
  useEffect(() => {
    if (saved.current === design) return
    const write = () => {
      if (saved.current === design) return
      const done = save(design)
      if (done) saved.current = design
      setOk(done)
    }
    const timer = setTimeout(write, DELAY)
    // 바꾸자마자 창을 닫아도 마지막 변경이 남게 한다.
    window.addEventListener('pagehide', write)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', write)
    }
  }, [design])
  return ok
}
