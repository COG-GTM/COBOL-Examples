import { picX } from '../../lib/pic';
import { unstring, UnstringDelimiter } from '../../lib/unstring';

export interface UnstringExample {
  title: string;
  source: string;
  lines: string[];
}

const SOURCE_LENGTH = 30;
const PART = { length: 15 };
const SINGLE = { length: 5 };

/** Reproduces the six examples from unstring.cbl and the lines they DISPLAY. */
export function unstringExamples(): UnstringExample[] {
  const examples: UnstringExample[] = [];
  const hello = picX('Hello World', SOURCE_LENGTH);

  const ex1 = unstring(hello, { delimiters: [{ value: ' ' }], into: [PART, PART] });
  examples.push({
    title: 'EX 1 : SIMPLE UNSTRING',
    source: hello,
    lines: [`PART1: ${ex1.fields[0].value}`, `PART2: ${ex1.fields[1].value}`],
  });

  const allSpaces: UnstringDelimiter[] = [{ value: ' ', all: true }];
  const ex2Lines: string[] = [];
  let pointer = 1;
  for (let i = 0; i < 2; i++) {
    const r = unstring(hello, { delimiters: allSpaces, into: [PART], pointer });
    pointer = r.pointer;
    ex2Lines.push(r.overflow ? 'ERROR: OVERFLOW' : 'Successfully unstrung.');
    ex2Lines.push(`PART VALUE: ${r.fields[0]?.value ?? ''}`, `POINTER: ${pointer}`);
  }
  examples.push({
    title: 'EX 2 : UNSTRING MULTIPLE TIMES INTO SAME DEST.',
    source: hello,
    lines: ex2Lines,
  });

  const ex3 = unstring(hello, { delimiters: allSpaces, into: [PART, PART], pointer: 1 });
  examples.push({
    title: 'EX 3 : UNSTRING INTO EXPLICIT FIELDS',
    source: hello,
    lines: [
      ex3.overflow ? 'ERROR: OVERFLOW' : 'Successfully unstrung.',
      `PART1: ${ex3.fields[0].value}`,
      `PART2: ${ex3.fields[1].value}`,
      `POINTER: ${ex3.pointer}`,
    ],
  });

  const multi: UnstringDelimiter[] = [
    { value: '<', all: true },
    { value: '>' },
    { value: '!' },
    { value: '|' },
  ];
  const ex4Source = picX('A<B<CD>E%FG!HIJ|KL!MN>OP#QR!ST', SOURCE_LENGTH);
  const ex4Lines: string[] = [];
  let tallying = 0;
  pointer = 1;
  while (pointer <= ex4Source.length) {
    const r = unstring(ex4Source, { delimiters: multi, into: [SINGLE], pointer, tallying });
    pointer = r.pointer;
    tallying = r.tallying;
    const field = r.fields[0];
    ex4Lines.push(
      `VALUE: ${field.value}`,
      `DELIMITER: ${field.delimiter || ' '}`,
      `CHAR COUNT:${field.count % 10}`,
      `CURRENT POINTER: ${pointer}`,
      `TOTAL FIELDS FILLED: ${tallying}`,
      '-------------------------------------------',
    );
  }
  examples.push({
    title: 'EX 4 : UNSTRING WITH MULTIPLE DELIMITERS',
    source: ex4Source,
    lines: ex4Lines,
  });

  const ex5Source = picX('A<B<CD>EFG!HIJ|KLMN>O', SOURCE_LENGTH);
  const ex5 = unstring(ex5Source, {
    delimiters: [
      { value: '<', all: true },
      { value: '>', all: true },
      { value: '!' },
      { value: '|' },
    ],
    into: Array.from({ length: 6 }, () => SINGLE),
  });
  const ex5Lines = ex5.fields.flatMap((f, i) => [
    `STRING NUMBER: ${i + 1}`,
    `VALUE: ${f.value}`,
    `DELIMITER: ${f.delimiter || ' '}`,
    `CHAR COUNT:${f.count % 10}`,
    '-------------------------------------------',
  ]);
  ex5Lines.push('TOTALS: ', `FIELDS FILLED: ${String(ex5.tallying).padStart(2, '0')}`);
  examples.push({
    title: 'EX 5 : UNSTRING WITH MULTIPLE DELIMITERS INTO MULTIPLE DESTINATIONS',
    source: ex5Source,
    lines: ex5Lines,
  });

  const formatted = '$123,456.12';
  const ex6 = unstring(formatted.slice(1), {
    delimiters: [{ value: ',' }, { value: '.' }],
    into: [1, 2, 3].map(() => ({ length: 3, numeric: true })),
  });
  examples.push({
    title: 'EX 6 : UNSTRING FORMATTED NUMBER',
    source: formatted,
    lines: ex6.fields.map((f, i) => `PART ${i + 1}: ${f.value}`),
  });

  return examples;
}
