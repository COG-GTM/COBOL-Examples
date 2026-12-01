# COBOL Examples (Angular)

Angular rewrite of the GnuCOBOL examples in this repository. See the
[root README](../README.md) for setup and the mapping from each COBOL program to its route.

- `src/app/examples.registry.ts` lists every example; it drives both the routes and the home page.
- `src/app/examples/<name>/` holds one standalone component per example.
- `src/app/lib/` holds the reusable COBOL-semantics helpers (PIC fields, UNSTRING, NUMVAL,
  MERGE/SORT/SEARCH, JSON/XML GENERATE, report layout, REDEFINES storage).
