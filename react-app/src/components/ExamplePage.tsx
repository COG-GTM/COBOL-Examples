import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, findExample } from '../examples/registry.ts'
import SourceViewer from './SourceViewer.tsx'

interface ExamplePageProps {
  slug: string
  /** The interactive port. Omit it for an example that has not been ported yet. */
  children?: ReactNode
}

export default function ExamplePage({ slug, children }: ExamplePageProps) {
  const example = findExample(slug)
  if (!example) throw new Error(`No example registered for slug "${slug}"`)
  const category = CATEGORIES.find((c) => c.id === example.category)

  return (
    <article className="example">
      <nav className="breadcrumb">
        <Link to="/">All examples</Link> / {category?.title}
      </nav>
      <h1>{example.title}</h1>
      <p className="lead">{example.summary}</p>
      <section className="panel try-it" aria-label="Try it">
        <div className="panel-header">
          <h2>Try it</h2>
        </div>
        {children ?? (
          <p className="notice">
            This program has not been ported yet. Its original COBOL source is shown below.
          </p>
        )}
      </section>
      <SourceViewer key={example.slug} files={example.sources} />
    </article>
  )
}
