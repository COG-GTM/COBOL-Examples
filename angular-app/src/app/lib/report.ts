import { picNine, picX, picZ9 } from './pic';

export interface StudentRecord {
  studentId: number;
  studentName: string;
  major: string;
  numCourses: number;
}

/** RD r-test-report: PAGE LIMIT 66, HEADING 1, FIRST DETAIL 6, LAST DETAIL 42. */
export const REPORT_LAYOUT = {
  pageLimit: 66,
  heading: 1,
  firstDetail: 6,
  lastDetail: 42,
} as const;

export const DETAIL_LINES_PER_PAGE = REPORT_LAYOUT.lastDetail - REPORT_LAYOUT.firstDetail + 1;

/** Parses the fixed-width input.txt layout: 9(6), X(20), XXX, 99. */
export function parseStudentRecords(text: string): StudentRecord[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const padded = picX(line, 31);
      return {
        studentId: Number(padded.slice(0, 6).replace(/\D/g, '') || 0),
        studentName: padded.slice(6, 26).trimEnd(),
        major: padded.slice(26, 29).trimEnd(),
        numCourses: Number(padded.slice(29, 31).replace(/\D/g, '') || 0),
      };
    });
}

export interface ReportPage {
  pageNumber: number;
  rows: StudentRecord[];
}

export function paginate(records: readonly StudentRecord[]): ReportPage[] {
  const pages: ReportPage[] = [];
  for (let i = 0; i < records.length; i += DETAIL_LINES_PER_PAGE) {
    pages.push({ pageNumber: pages.length + 1, rows: records.slice(i, i + DETAIL_LINES_PER_PAGE) });
  }
  return pages.length ? pages : [{ pageNumber: 1, rows: [] }];
}

function placeAt(line: string, column: number, text: string): string {
  const base = line.padEnd(column - 1 + text.length, ' ');
  return base.slice(0, column - 1) + text + base.slice(column - 1 + text.length);
}

/** Renders one page as plain text using the same column positions as the report section. */
export function renderPageText(page: ReportPage): string {
  const lines: string[] = [];
  // TYPE REPORT HEADING: printed once, at the top of the first page.
  if (page.pageNumber === 1) {
    lines.push(placeAt('', 44, 'Customer Order Report'));
    lines.push(placeAt(placeAt('', 100, 'PAGE'), 105, picZ9(page.pageNumber, 3)));
  }
  while (lines.length < REPORT_LAYOUT.firstDetail - 1) lines.push('');
  for (const row of page.rows) {
    let line = placeAt('', 4, picNine(row.studentId, 6));
    line = placeAt(line, 15, picX(row.studentName, 20));
    line = placeAt(line, 40, picX(row.major, 3));
    line = placeAt(line, 46, picNine(row.numCourses, 2));
    lines.push(line.trimEnd());
  }
  return lines.join('\n');
}
