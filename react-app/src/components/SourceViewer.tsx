import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { loadSource } from '../lib/sources.ts'
import { REPO_URL } from './Layout.tsx'

export default function SourceViewer({ files }: { files: string[] }) {
  const [active, setActive] = useState(files[0])
  const [loaded, setLoaded] = useState<{ file: string; text: string } | null>(null)
  const id = useId()
  const tabId = (file: string) => `${id}-tab-${files.indexOf(file)}`
  const panelId = `${id}-panel`

  useEffect(() => {
    let cancelled = false
    loadSource(active).then(
      (text) => !cancelled && setLoaded({ file: active, text }),
      () => !cancelled && setLoaded({ file: active, text: `Could not load ${active}.` }),
    )
    return () => {
      cancelled = true
    }
  }, [active])

  const text = loaded?.file === active ? loaded.text : 'Loading…'

  function onTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = files.indexOf(active)
    const next = {
      ArrowRight: (index + 1) % files.length,
      ArrowLeft: (index - 1 + files.length) % files.length,
      Home: 0,
      End: files.length - 1,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setActive(files[next])
    document.getElementById(tabId(files[next]))?.focus()
  }

  return (
    <section className="panel source-viewer" aria-label="COBOL source">
      <div className="panel-header">
        <h2>Original source</h2>
        <a href={`${REPO_URL}/blob/main/${active}`}>View on GitHub</a>
      </div>
      {files.length > 1 && (
        <div className="tabs" role="tablist" aria-label="Source files" onKeyDown={onTabKeyDown}>
          {files.map((file) => (
            <button
              key={file}
              id={tabId(file)}
              type="button"
              role="tab"
              aria-selected={file === active}
              aria-controls={panelId}
              tabIndex={file === active ? 0 : -1}
              className={file === active ? 'tab active' : 'tab'}
              onClick={() => setActive(file)}
            >
              {file.split('/').pop()}
            </button>
          ))}
        </div>
      )}
      <pre
        className="source"
        data-testid="source"
        tabIndex={0}
        {...(files.length > 1 && { id: panelId, role: 'tabpanel', 'aria-labelledby': tabId(active) })}
      >
        {text}
      </pre>
    </section>
  )
}
