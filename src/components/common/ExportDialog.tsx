import { useEffect, useMemo, useRef, useState } from 'react'
import shape from '../../kit/components.css?raw'
import { exportCode, type CodeFile } from '../../utils/exportCode'
import kit from '../../kit/components.tsx?raw'
import type { Design } from '../../utils/system'

function download({ name, code }: CodeFile) {
  const url = URL.createObjectURL(new Blob([code], { type: 'text/plain' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export function ExportDialog({ design, onClose }: { design: Design; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const files = useMemo(() => exportCode(design, shape, kit), [design])
  const [index, setIndex] = useState(0)
  const [message, setMessage] = useState('')
  const file = files[index]

  useEffect(() => {
    // 정리할 때 닫으면 개발 모드의 두 번째 실행에서 close 이벤트가 창을 없앤다.
    if (!dialog.current!.open) dialog.current!.showModal()
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(file.code)
      setMessage(`복사했어요: ${file.name}`)
    } catch {
      setMessage('복사하지 못했어요. 코드를 직접 선택하거나 파일로 받아 주세요.')
    }
  }

  return (
    <dialog ref={dialog} className="export" aria-labelledby="export-title" onClose={onClose}>
      <h1 id="export-title">코드 내보내기</h1>
      <p>
        파일 세 개를 React 프로젝트의 같은 폴더에 넣으면 이 화면이 그대로 나와요. 밝은 모드와 어두운 모드는
        기기 설정을 따라가요.
      </p>
      <div className="files" role="group" aria-label="파일">
        {files.map((f, i) => (
          <button
            key={f.name}
            type="button"
            className="plain"
            aria-pressed={i === index}
            onClick={() => {
              setIndex(i)
              setMessage('')
            }}
          >
            {f.name}
          </button>
        ))}
      </div>
      <pre tabIndex={0} aria-label={file.name}>
        <code>{file.code}</code>
      </pre>
      <div className="dialog-actions">
        <button type="button" className="plain" onClick={() => void copy()}>
          복사
        </button>
        <button type="button" className="plain" onClick={() => download(file)}>
          파일 받기
        </button>
        <p role="status">{message}</p>
        <button type="button" className="plain" onClick={() => dialog.current?.close()}>
          닫기
        </button>
      </div>
    </dialog>
  )
}
