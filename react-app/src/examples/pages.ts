import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

// A ported example is a folder `src/examples/<slug>/` whose `index.tsx` default-exports its page.
// No registration is needed: the page is picked up here by its folder name.
const modules = import.meta.glob<{ default: ComponentType }>('./*/index.tsx')

export const PAGES: Record<string, LazyExoticComponent<ComponentType>> = Object.fromEntries(
  Object.entries(modules).map(([path, load]) => [path.split('/')[1], lazy(load)]),
)

export function isPorted(slug: string): boolean {
  return slug in PAGES
}
