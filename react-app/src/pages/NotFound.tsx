import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="not-found">
      <h1>Page not found</h1>
      <Link to="/">Back to all examples</Link>
    </div>
  )
}
