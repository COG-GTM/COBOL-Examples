import { Link, Outlet } from 'react-router-dom'

export const REPO_URL = 'https://github.com/COG-GTM/COBOL-Examples'

export default function Layout() {
  return (
    <div className="app">
      <header className="app-header">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            CBL
          </span>
          COBOL Examples
        </Link>
        <a href={REPO_URL} className="header-link">
          Source on GitHub
        </a>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">
        Interactive React ports of the GnuCOBOL programs in this repository.
      </footer>
    </div>
  )
}
