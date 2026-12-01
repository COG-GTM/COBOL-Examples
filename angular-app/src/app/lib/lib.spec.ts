import { compBytes, picNine, picX, picXJustifiedRight, picZ9 } from './pic';
import { cobolTrim, isNumericClass, numval, splitCommandLine, tallyAll } from './strings';
import { unstring } from './unstring';
import { ascending, binarySearch, mergeSort, mergeTwo, sequentialSearch } from './sorting';
import { byteLength, jsonGenerate, xmlGenerate } from './generate';
import { paginate, parseStudentRecords, renderPageText, DETAIL_LINES_PER_PAGE } from './report';
import { SharedStorage } from './storage';
import { acceptFromValues } from './accept-from';
import { summarize } from './timing';

describe('pic helpers', () => {
  it('pads and truncates like MOVE', () => {
    expect(picX('abc', 5)).toBe('abc  ');
    expect(picX('abcdef', 3)).toBe('abc');
    expect(picXJustifiedRight('12', 5)).toBe('   12');
    expect(picNine(24, 3)).toBe('024');
    expect(picNine(12345, 3)).toBe('345');
    expect(picZ9(24, 3)).toBe(' 24');
    expect(compBytes(24, 3)).toEqual(['00', '18']);
  });
});

describe('string helpers', () => {
  it('trims like FUNCTION TRIM', () => {
    expect(cobolTrim('  hi  ')).toBe('hi');
    expect(cobolTrim('  hi  ', 'leading')).toBe('hi  ');
    expect(cobolTrim('  hi  ', 'trailing')).toBe('  hi');
  });

  it('tests IS NUMERIC', () => {
    expect(isNumericClass('0123')).toBe(true);
    expect(isNumericClass('12 ')).toBe(false);
    expect(isNumericClass('')).toBe(false);
  });

  it('parses NUMVAL arguments', () => {
    expect(numval('  12.75')).toBe(12.75);
    expect(numval('-3')).toBe(-3);
    expect(numval('3.5-')).toBe(-3.5);
    expect(numval('7 CR')).toBe(-7);
    expect(numval('abc')).toBeNull();
    expect(numval('-1-')).toBeNull();
  });

  it('splits command lines and tallies flags', () => {
    expect(splitCommandLine('--test "hello world" 42')).toEqual(['--test', 'hello world', '42']);
    expect(splitCommandLine('--name="Ada Lovelace" x')).toEqual(['--name=Ada Lovelace', 'x']);
    expect(splitCommandLine('a "" b')).toEqual(['a', '', 'b']);
    expect(splitCommandLine("O'Connor 42")).toEqual(["O'Connor", '42']);
    expect(tallyAll('a --TEST b --test', '--test')).toBe(2);
  });
});

describe('unstring', () => {
  const hello = picX('Hello World', 30);

  it('splits on a single delimiter', () => {
    const r = unstring(hello, {
      delimiters: [{ value: ' ' }],
      into: [{ length: 15 }, { length: 15 }],
    });
    expect(r.fields.map((f) => f.value.trim())).toEqual(['Hello', 'World']);
  });

  it('reports overflow and advances the pointer', () => {
    const delimiters = [{ value: ' ', all: true }];
    const first = unstring(hello, { delimiters, into: [{ length: 15 }], pointer: 1 });
    expect(first.overflow).toBe(true);
    expect(first.pointer).toBe(7);
    const second = unstring(hello, { delimiters, into: [{ length: 15 }], pointer: first.pointer });
    expect(second.fields[0].value.trim()).toBe('World');
    expect(second.overflow).toBe(false);
    expect(second.pointer).toBe(31);
  });

  it('captures DELIMITER IN, COUNT IN and TALLYING', () => {
    const r = unstring('A<<B!CD', {
      delimiters: [{ value: '<', all: true }, { value: '!' }],
      into: [{ length: 5 }, { length: 5 }, { length: 5 }],
    });
    expect(r.fields).toEqual([
      { value: 'A    ', delimiter: '<', count: 1 },
      { value: 'B    ', delimiter: '!', count: 1 },
      { value: 'CD   ', delimiter: '', count: 2 },
    ]);
    expect(r.tallying).toBe(3);
  });

  it('fills fields by size without delimiters', () => {
    const r = unstring('ABCDEFG', {
      delimiters: [],
      into: [{ length: 3 }, { length: 3 }, { length: 3 }],
    });
    expect(r.fields.map((f) => f.value)).toEqual(['ABC', 'DEF', 'G  ']);
    expect(r.overflow).toBe(false);
  });

  it('zero-fills numeric receiving fields', () => {
    const r = unstring('123,456.12', {
      delimiters: [{ value: ',' }, { value: '.' }],
      into: [1, 2, 3].map(() => ({ length: 3, numeric: true })),
    });
    expect(r.fields.map((f) => f.value)).toEqual(['123', '456', '012']);
  });
});

describe('sorting and searching', () => {
  const byValue = ascending<number>((n) => n);

  it('merges and merge-sorts', () => {
    expect(mergeTwo([1, 4, 9], [2, 3, 10], byValue)).toEqual([1, 2, 3, 4, 9, 10]);
    expect(mergeSort([5, 1, 4, 2, 3], byValue)).toEqual([1, 2, 3, 4, 5]);
  });

  it('binary and sequential search', () => {
    expect(binarySearch([1, 3, 5, 7], (n) => n - 5)).toEqual({ index: 2, comparisons: 2 });
    expect(binarySearch([1, 3, 5, 7], (n) => n - 4).index).toBe(-1);
    expect(sequentialSearch([2, 3, 1], (n) => n === 1)).toEqual({ index: 2, comparisons: 3 });
  });
});

describe('JSON / XML generate', () => {
  const record = {
    name: 'ws-record',
    fields: [
      { cobolName: 'ws-record-name', nameOverride: 'name', value: 'Test Name ' },
      { cobolName: 'ws-record-blank', value: '          ' },
      { cobolName: 'ws-record-flag', nameOverride: 'enabled', value: 'true ', attribute: true },
    ],
  };

  it('generates JSON with trailing spaces removed', () => {
    expect(jsonGenerate(record)).toBe(
      '{"ws-record":{"name":"Test Name","ws-record-blank":" ","enabled":"true"}}',
    );
  });

  it('suppresses only ordinary spaces and counts UTF-8 bytes', () => {
    const nbsp = { name: 'r', fields: [{ cobolName: 'f', value: '\u00a0 ' }] };
    expect(xmlGenerate(nbsp, { suppressWhenSpaces: true })).toContain('<f>');
    expect(byteLength('José')).toBe(5);
  });

  it('generates XML with declaration, attributes and suppression', () => {
    expect(xmlGenerate(record, { xmlDeclaration: true, suppressWhenSpaces: true })).toBe(
      '<?xml version="1.0" encoding="UTF-8"?><ws-record enabled="true"><name>Test Name</name></ws-record>',
    );
  });
});

describe('report writer', () => {
  it('parses fixed-width records and paginates', () => {
    const records = parseStudentRecords('003345Test Name2          PHY12\n');
    expect(records).toEqual([
      { studentId: 3345, studentName: 'Test Name2', major: 'PHY', numCourses: 12 },
    ]);
    const many = Array.from({ length: DETAIL_LINES_PER_PAGE + 1 }, () => records[0]);
    expect(paginate(many).map((p) => p.rows.length)).toEqual([DETAIL_LINES_PER_PAGE, 1]);
    const text = renderPageText(paginate(records)[0]).split('\n');
    expect(text[0].indexOf('Customer Order Report')).toBe(43);
    expect(text[1].indexOf('PAGE')).toBe(99);
    expect(text[5]).toBe('   003345     Test Name2               PHY   12');
    const page2 = renderPageText(paginate(many)[1]).split('\n');
    expect(page2[0]).toBe('');
    expect(page2[5]).toBe(text[5]);
  });
});

describe('shared storage', () => {
  it('reads the same bytes through text and float views', () => {
    const storage = new SharedStorage(10);
    storage.writeFloat64(0, 12345.63);
    expect(storage.readFloat64(0)).toBe(12345.63);
    storage.writeText(0, 10, 'ABC123');
    expect(storage.readText(0, 10)).toBe('ABC123    ');
    expect(storage.hex(0, 3)).toEqual(['41', '42', '43']);
    storage.writeText(0, 10, 'Ł');
    expect(storage.hex(0, 3)).toEqual(['C5', '81', '20']);
  });
});

describe('accept from / timing', () => {
  it('formats ACCEPT FROM values', () => {
    const v = acceptFromValues(new Date(2021, 1, 3, 4, 5, 6, 780));
    expect(v['date']).toBe('210203');
    expect(v['date yyyymmdd']).toBe('20210203');
    expect(v['day yyyyddd']).toBe('2021034');
    expect(v['time']).toBe('04050678');
    expect(v['day-of-week']).toBe('3');
  });

  it('summarizes durations', () => {
    expect(summarize([1, 2, 3])).toEqual({ runs: 3, total: 6, average: 2, min: 1, max: 3 });
    expect(summarize([]).runs).toBe(0);
  });
});
