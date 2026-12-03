# COBOL Examples — React app

Interactive React ports of the GnuCOBOL programs in this repository. Every example folder at the
repository root gets one page that shows an interactive version of the program next to its
original COBOL source.

## Run it

Requires Node.js `^22.12.0`, `^24.0.0` or `>=26.0.0` (the versions Vitest supports).

```sh
cd react-app
npm install
npm run dev        # http://localhost:5173
```

| Command         | What it does                         |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the dev server                 |
| `npm test`      | Run the Vitest suite once            |
| `npm run lint`  | Lint with oxlint                     |
| `npm run build` | Type-check and build into `dist/`    |

`npm run build` produces a static site with relative asset paths and hash routing, so `dist/`
can be served from any static host or sub-path.

## How it is organized

```
react-app/src/
  App.tsx                  routes: / (catalog), /examples/:slug, not found
  examples/registry.ts     metadata for every example: slug, title, category, summary, sources
  examples/pages.ts        auto-discovers ported pages (src/examples/<slug>/index.tsx)
  examples/<slug>/         one folder per ported example (see below)
  components/ExamplePage   page frame: title, summary, "Try it" panel, original source viewer
  components/Console       renders DISPLAY output lines in a terminal-style block
  cobol/                   shared helpers that mimic COBOL data semantics (PIC X, PIC 9, ...)
  lib/sources.ts           loads the original .cbl/.sql/.txt files from the repository root
```

Every example in `registry.ts` already has a route. Until its folder exists the page shows
"not ported yet" with the original source.

## Porting an example

The slug is the example's folder name at the repository root (for example `trim`,
`json_generate`). To port one:

1. Create `src/examples/<slug>/logic.ts` with pure functions that reproduce the program. Return
   the console output as `string[]`, one entry per `DISPLAY` line, exactly as GnuCOBOL prints it
   (fixed-width fields padded, numeric fields zero-filled). Put reusable COBOL semantics in
   `src/cobol/` instead.
2. Create `src/examples/<slug>/logic.test.ts`. Pin the output against what the COBOL program
   prints (compile it with `cobc -x` where possible and copy the real output).
3. Create `src/examples/<slug>/index.tsx` that default-exports the page. Wrap it in
   `<ExamplePage slug="<slug>">`; put the inputs that replace `ACCEPT` in it and show the output
   with `<Console lines={...} />`.
4. Add a render test in `src/examples/<slug>/index.test.tsx` (render the page with
   `renderPage` from `src/test/renderPage.tsx`).

For a program that ACCEPTs input, show each prompt followed by what was typed, as a terminal
would (`INPUT: 5`), then the program's own DISPLAY lines. For `SECURE` or `NO-ECHO` fields, echo
what the terminal shows instead (asterisks or nothing), never the typed text.

Screen-mode programs (`DISPLAY ... AT`, `LINE`/`COLUMN`, colors, mouse) don't fit a line
console. Model them with the virtual terminal in `src/cobol/screen.ts` (`createScreen`,
`display` with 1-based positions) and render it with `<ScreenView screen={...} label="Terminal" />`, whose
cells carry `data-line`/`data-column` for `cellFromEvent`. Pin `screenText(screen)` against
the program's real screen (run it in a pty sized to the rows it uses, e.g. an 80×24 tmux pane,
or 80×27 for `display_timing`).

No registration is needed: `pages.ts` picks up the new folder, the catalog marks the example
"Interactive", and you only touch files inside your own folder (plus `src/cobol/` for shared
helpers). Keep each pull request to one category of examples so it is safe to merge on its own.

```tsx
// src/examples/<slug>/index.tsx
import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { run } from './logic.ts'

export default function Page() {
  const [input, setInput] = useState('42')
  return (
    <ExamplePage slug="<slug>">
      <label className="field">
        Enter a value
        <input value={input} onChange={(e) => setInput(e.target.value)} />
      </label>
      <Console lines={run(input)} />
    </ExamplePage>
  )
}
```

CSS classes available to pages: `field` (label + input), `notice`, `panel`, and the default
`button` style. Styles live in `src/index.css`; the palette is blue.
