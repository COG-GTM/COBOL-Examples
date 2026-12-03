export type Category = 'strings' | 'records' | 'files' | 'runtime' | 'screen' | 'sql'

export interface ExampleMeta {
  /** Folder name of the COBOL example at the repository root; also the URL slug. */
  slug: string
  title: string
  category: Category
  summary: string
  /** Source files to show, relative to the repository root. */
  sources: string[]
}

export const CATEGORIES: { id: Category; title: string }[] = [
  { id: 'strings', title: 'Strings & numbers' },
  { id: 'records', title: 'Records & data' },
  { id: 'files', title: 'Files, sorting & reports' },
  { id: 'runtime', title: 'Program structure & runtime' },
  { id: 'screen', title: 'Screen I/O' },
  { id: 'sql', title: 'Embedded SQL' },
]

export const EXAMPLES: ExampleMeta[] = [
  {
    slug: 'trim',
    title: 'TRIM',
    category: 'strings',
    summary: 'Remove leading and/or trailing spaces with FUNCTION TRIM.',
    sources: ['trim/trim.cbl'],
  },
  {
    slug: 'unstring',
    title: 'UNSTRING',
    category: 'strings',
    summary: 'Split a string on delimiters with POINTER, DELIMITER IN, COUNT IN and TALLYING.',
    sources: ['unstring/unstring.cbl'],
  },
  {
    slug: 'is_numeric',
    title: 'IS NUMERIC',
    category: 'strings',
    summary: 'Class test on plain, right-justified zero-filled and trimmed input.',
    sources: ['is_numeric/is_numeric.cbl'],
  },
  {
    slug: 'numval_test',
    title: 'NUMVAL',
    category: 'strings',
    summary: 'Convert alphanumeric text to a number with FUNCTION NUMVAL.',
    sources: ['numval_test/numval_test.cbl'],
  },
  {
    slug: 'comp_test',
    title: 'COMP conversion',
    category: 'strings',
    summary: 'Move values between COMP, PIC 999 and edited PIC ZZ9 fields.',
    sources: ['comp_test/comp_test.cbl'],
  },
  {
    slug: 'redifines',
    title: 'REDEFINES',
    category: 'records',
    summary: 'Alternate views of the same storage: person vs. corporation names, text vs. COMP-2.',
    sources: ['redifines/redefines.cbl'],
  },
  {
    slug: 'json_generate',
    title: 'JSON GENERATE',
    category: 'records',
    summary: 'Serialize a COBOL record to JSON with renamed fields.',
    sources: ['json_generate/json_generate.cbl'],
  },
  {
    slug: 'xml_generate',
    title: 'XML GENERATE',
    category: 'records',
    summary: 'Serialize a COBOL record to XML with attributes and SUPPRESS WHEN SPACES.',
    sources: ['xml_generate/xml_generate.cbl'],
  },
  {
    slug: 'search',
    title: 'SEARCH / SEARCH ALL',
    category: 'records',
    summary: 'Binary search on a keyed table and sequential search on an unkeyed one.',
    sources: ['search/search.cbl'],
  },
  {
    slug: 'merge_sort',
    title: 'MERGE & SORT',
    category: 'files',
    summary: 'Merge two customer files on id, then sort the result by contract id descending.',
    sources: ['merge_sort/merge_sort_test.cbl'],
  },
  {
    slug: 'report_writer',
    title: 'Report Writer',
    category: 'files',
    summary: 'Generate a paged report from a line sequential input file.',
    sources: ['report_writer/report_test.cbl', 'report_writer/input.txt'],
  },
  {
    slug: 'sub_program',
    title: 'Sub-programs',
    category: 'runtime',
    summary: 'CALL BY CONTENT vs. BY REFERENCE, WORKING-STORAGE vs. LOCAL-STORAGE, and CANCEL.',
    sources: ['sub_program/main_app.cbl', 'sub_program/sub.cbl'],
  },
  {
    slug: 'accept',
    title: 'ACCEPT',
    category: 'runtime',
    summary: 'Console and screen-mode ACCEPT options, and ACCEPT ... FROM runtime values.',
    sources: ['accept/accept.cbl', 'accept/accept-secure.cbl', 'accept/accept_from.cbl'],
  },
  {
    slug: 'read_command_args',
    title: 'Command-line arguments',
    category: 'runtime',
    summary: 'Read the full command line or individual arguments.',
    sources: [
      'read_command_args/read_cmd_line_args.cbl',
      'read_command_args/read_specific_cmd_line_args.cbl',
    ],
  },
  {
    slug: 'display_test',
    title: 'Positioned DISPLAY',
    category: 'screen',
    summary: 'DISPLAY at line/column with blank line, erase EOL, bell and colors.',
    sources: ['display_test/display-test.cbl'],
  },
  {
    slug: 'screen_size',
    title: 'Screen size',
    category: 'screen',
    summary: 'Read terminal dimensions with ACCEPT FROM LINES/COLUMNS and CBL_GET_SCR_SIZE.',
    sources: ['screen_size/get_screen_size.cbl'],
  },
  {
    slug: 'mouse',
    title: 'Mouse drawing',
    category: 'screen',
    summary: 'Draw on the screen with the left mouse button and pick colors with number keys.',
    sources: ['mouse/mouse_example.cbl'],
  },
  {
    slug: 'display_timing',
    title: 'DISPLAY timing',
    category: 'screen',
    summary: 'Time 100 full-screen redraws using AT vs. LINE/COLUMN positioning.',
    sources: ['display_timing/display_timing.cbl'],
  },
  {
    slug: 'sql',
    title: 'Embedded SQL',
    category: 'sql',
    summary: 'Query an accounts table with cursors: all rows, disabled rows, and a LIKE search on name, phone or address.',
    sources: ['sql/sql_example.cbl', 'sql/create_test_db.sql', 'sql/generated_sql_ex.cbl'],
  },
]

export function findExample(slug: string | undefined): ExampleMeta | undefined {
  return EXAMPLES.find((example) => example.slug === slug)
}
