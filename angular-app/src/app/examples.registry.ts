import { Type } from '@angular/core';

export type ExampleCategory =
  | 'Screen & display'
  | 'Input & runtime'
  | 'Numbers'
  | 'Strings & tables'
  | 'Data & files'
  | 'Program structure';

export interface ExampleInfo {
  path: string;
  title: string;
  category: ExampleCategory;
  summary: string;
  /** Original COBOL sources, relative to the repository root. */
  cobolSources: string[];
  load: () => Promise<Type<unknown>>;
}

export const COBOL_SOURCE_BASE_URL = 'https://github.com/COG-GTM/COBOL-Examples/blob/main/';

export const EXAMPLES: readonly ExampleInfo[] = [
  {
    path: 'display-test',
    title: 'DISPLAY options',
    category: 'Screen & display',
    summary: 'Positioned, coloured text output (DISPLAY ... AT / LINE / COLUMN / BELL / colours).',
    cobolSources: ['display_test/display-test.cbl'],
    load: () => import('./examples/display-test/display-test').then((m) => m.DisplayTest),
  },
  {
    path: 'display-timing',
    title: 'Display timing',
    category: 'Screen & display',
    summary: 'Times two ways of repainting a 20x80 screen and averages the results.',
    cobolSources: ['display_timing/display_timing.cbl'],
    load: () => import('./examples/display-timing/display-timing').then((m) => m.DisplayTiming),
  },
  {
    path: 'mouse',
    title: 'Mouse drawing',
    category: 'Screen & display',
    summary: 'Draw on a character grid with the mouse; number keys change the colour.',
    cobolSources: ['mouse/mouse_example.cbl'],
    load: () => import('./examples/mouse/mouse').then((m) => m.MouseExample),
  },
  {
    path: 'screen-size',
    title: 'Screen size',
    category: 'Screen & display',
    summary: 'Live viewport size in pixels and in character lines/columns.',
    cobolSources: ['screen_size/get_screen_size.cbl'],
    load: () => import('./examples/screen-size/screen-size').then((m) => m.ScreenSize),
  },
  {
    path: 'accept',
    title: 'ACCEPT input',
    category: 'Input & runtime',
    summary:
      'Input with timeout, auto-skip, no-echo, upper-case and secure fields, plus ACCEPT FROM.',
    cobolSources: ['accept/accept.cbl', 'accept/accept-secure.cbl', 'accept/accept_from.cbl'],
    load: () => import('./examples/accept/accept').then((m) => m.AcceptExample),
  },
  {
    path: 'read-command-args',
    title: 'Command-line arguments',
    category: 'Input & runtime',
    summary: 'Reads arguments from the URL query string and detects the --test flag.',
    cobolSources: [
      'read_command_args/read_cmd_line_args.cbl',
      'read_command_args/read_specific_cmd_line_args.cbl',
    ],
    load: () =>
      import('./examples/read-command-args/read-command-args').then((m) => m.ReadCommandArgs),
  },
  {
    path: 'is-numeric',
    title: 'IS NUMERIC',
    category: 'Numbers',
    summary: 'Plain, right-justified/zero-filled and trimmed IS NUMERIC class tests.',
    cobolSources: ['is_numeric/is_numeric.cbl'],
    load: () => import('./examples/is-numeric/is-numeric').then((m) => m.IsNumeric),
  },
  {
    path: 'numval',
    title: 'NUMVAL',
    category: 'Numbers',
    summary: 'Converts text to a number with NUMVAL and adds it to a PIC 9(10) value.',
    cobolSources: ['numval_test/numval_test.cbl'],
    load: () => import('./examples/numval/numval').then((m) => m.Numval),
  },
  {
    path: 'comp',
    title: 'COMP conversion',
    category: 'Numbers',
    summary: 'Binary (COMP) vs display (PIC 999) vs edited (PIC ZZ9) representations.',
    cobolSources: ['comp_test/comp_test.cbl'],
    load: () => import('./examples/comp/comp').then((m) => m.CompConversion),
  },
  {
    path: 'trim',
    title: 'TRIM',
    category: 'Strings & tables',
    summary: 'FUNCTION TRIM with LEADING / TRAILING, and moving results into a PIC X(30) field.',
    cobolSources: ['trim/trim.cbl'],
    load: () => import('./examples/trim/trim').then((m) => m.Trim),
  },
  {
    path: 'unstring',
    title: 'UNSTRING',
    category: 'Strings & tables',
    summary:
      'Splits strings with pointers, multiple delimiters, DELIMITER IN, COUNT IN and TALLYING.',
    cobolSources: ['unstring/unstring.cbl'],
    load: () => import('./examples/unstring/unstring').then((m) => m.Unstring),
  },
  {
    path: 'search',
    title: 'SEARCH / SEARCH ALL',
    category: 'Strings & tables',
    summary: 'Binary search on a keyed table and sequential search on an unkeyed table.',
    cobolSources: ['search/search.cbl'],
    load: () => import('./examples/search/search').then((m) => m.Search),
  },
  {
    path: 'merge-sort',
    title: 'MERGE and SORT',
    category: 'Data & files',
    summary: 'Merges two customer files on customer id, then sorts by descending contract id.',
    cobolSources: ['merge_sort/merge_sort_test.cbl'],
    load: () => import('./examples/merge-sort/merge-sort').then((m) => m.MergeSort),
  },
  {
    path: 'report-writer',
    title: 'Report Writer',
    category: 'Data & files',
    summary: 'Paged "Customer Order Report" generated from fixed-width input records.',
    cobolSources: ['report_writer/report_test.cbl', 'report_writer/input.txt'],
    load: () => import('./examples/report-writer/report-writer').then((m) => m.ReportWriter),
  },
  {
    path: 'json-generate',
    title: 'JSON GENERATE',
    category: 'Data & files',
    summary: 'Serializes a record to JSON with NAME OF overrides.',
    cobolSources: ['json_generate/json_generate.cbl'],
    load: () => import('./examples/json-generate/json-generate').then((m) => m.JsonGenerate),
  },
  {
    path: 'xml-generate',
    title: 'XML GENERATE',
    category: 'Data & files',
    summary: 'Serializes a record to XML with a declaration, attributes and SUPPRESS WHEN SPACES.',
    cobolSources: ['xml_generate/xml_generate.cbl'],
    load: () => import('./examples/xml-generate/xml-generate').then((m) => m.XmlGenerate),
  },
  {
    path: 'sql',
    title: 'Embedded SQL',
    category: 'Data & files',
    summary: 'Not ported: needs a PostgreSQL backend. Explains what the original does.',
    cobolSources: ['sql/sql_example.cbl', 'sql/create_test_db.sql'],
    load: () => import('./examples/sql/sql').then((m) => m.Sql),
  },
  {
    path: 'redefines',
    title: 'REDEFINES',
    category: 'Program structure',
    summary: 'Several typed views over the same bytes, and a discriminated union for customers.',
    cobolSources: ['redifines/redefines.cbl'],
    load: () => import('./examples/redefines/redefines').then((m) => m.Redefines),
  },
  {
    path: 'sub-program',
    title: 'Sub-programs',
    category: 'Program structure',
    summary: 'CALL BY CONTENT / BY REFERENCE, WORKING- vs LOCAL-STORAGE and CANCEL via a service.',
    cobolSources: ['sub_program/main_app.cbl', 'sub_program/sub.cbl'],
    load: () => import('./examples/sub-program/sub-program').then((m) => m.SubProgram),
  },
];

export function findExample(path: string): ExampleInfo | undefined {
  return EXAMPLES.find((e) => e.path === path);
}
