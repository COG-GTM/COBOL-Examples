import { Suspense } from 'react'
import { useParams } from 'react-router-dom'
import ExamplePage from '../components/ExamplePage.tsx'
import { PAGES } from '../examples/pages.ts'
import { findExample } from '../examples/registry.ts'
import NotFound from './NotFound.tsx'

export default function ExampleRoute() {
  const { slug } = useParams()
  const example = findExample(slug)
  if (!example) return <NotFound />

  const Page = PAGES[example.slug]
  if (!Page) return <ExamplePage slug={example.slug} />

  return (
    <Suspense fallback={<p className="notice">Loading…</p>}>
      <Page />
    </Suspense>
  )
}
