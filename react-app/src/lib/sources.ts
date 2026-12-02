// Raw text of the original COBOL example files at the repository root, keyed like 'trim/trim.cbl'.
const modules = import.meta.glob<string>(
  ['../../../*/*.cbl', '../../../*/*.sql', '../../../*/*.txt', '!../../../react-app/**'],
  { query: '?raw', import: 'default' },
)

const loaders: Record<string, () => Promise<string>> = Object.fromEntries(
  Object.entries(modules).map(([path, load]) => [path.replace('../../../', ''), load]),
)

export function hasSource(path: string): boolean {
  return path in loaders
}

export async function loadSource(path: string): Promise<string> {
  const load = loaders[path]
  if (!load) throw new Error(`Unknown source file: ${path}`)
  return load()
}
