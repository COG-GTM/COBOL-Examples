import { Link } from 'react-router-dom'
import { isPorted } from '../examples/pages.ts'
import { CATEGORIES, EXAMPLES } from '../examples/registry.ts'

export default function Home() {
  const portedCount = EXAMPLES.filter((e) => isPorted(e.slug)).length

  return (
    <div className="home">
      <section className="hero">
        <h1>COBOL Examples, in the browser</h1>
        <p>
          Each GnuCOBOL example from this repository, rebuilt as an interactive React page next to
          its original source. {portedCount} of {EXAMPLES.length} examples are interactive so far.
        </p>
      </section>
      {CATEGORIES.map((category) => (
        <section key={category.id} className="category" aria-labelledby={`cat-${category.id}`}>
          <h2 id={`cat-${category.id}`}>{category.title}</h2>
          <ul className="card-grid">
            {EXAMPLES.filter((e) => e.category === category.id).map((example) => (
              <li key={example.slug}>
                <Link to={`/examples/${example.slug}`} className="card">
                  <span className="card-title">{example.title}</span>
                  <span className="card-summary">{example.summary}</span>
                  <span className={isPorted(example.slug) ? 'badge ported' : 'badge'}>
                    {isPorted(example.slug) ? 'Interactive' : 'Source only'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
