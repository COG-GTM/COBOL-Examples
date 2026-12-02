import { HashRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.tsx'
import ExampleRoute from './pages/ExampleRoute.tsx'
import Home from './pages/Home.tsx'
import NotFound from './pages/NotFound.tsx'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="examples/:slug" element={<ExampleRoute />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  )
}
