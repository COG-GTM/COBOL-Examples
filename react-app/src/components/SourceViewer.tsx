import { useEffect, useState } from 'react'
import { loadSource } from '../lib/sources.ts'
import { REPO_URL } from './Layout.tsx'

export default function SourceViewer({ files }: { files: string[] }) {
  const [active, setActive] = useState(files[0])
  const [loaded, setLoaded] = useState<{ file: string; text: string } | null>(null)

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

  return (
    <section className="panel source-viewer" aria-label="COBOL source">
      <div className="panel-header">
        <h2>Original source</h2>
        <a href={`${REPO_URL}/blob/main/${active}`}>View on GitHub</a>
      </div>
      {files.length > 1 && (
        <div className="tabs" role="tablist">
          {files.map((file) => (
            <button
              key={file}
              type="button"
              role="tab"
              aria-selected={file === active}
              className={file === active ? 'tab active' : 'tab'}
              onClick={() => setActive(file)}
            >
              {file.split('/').pop()}
            </button>
          ))}
        </div>
      )}
      <pre className="source" data-testid="source">
        {text}
      </pre>
    </section>
  )
}
