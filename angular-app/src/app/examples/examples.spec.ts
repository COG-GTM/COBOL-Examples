import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { mergeCustomerFiles, sortByContractIdDesc, MergeSort } from './merge-sort/merge-sort';
import { EAST_CUSTOMERS, WEST_CUSTOMERS, toFixedRecord } from './merge-sort/customers';
import { numericChecks } from './is-numeric/is-numeric';
import { trimRows } from './trim/trim';
import { unstringExamples } from './unstring/unstring-examples';
import { searchByAllKeys, searchById1, searchUnkeyed } from './search/search';
import { representations } from './comp/comp';
import { dataTypeViews, sampleCustomers } from './redefines/customers';
import { SubAppService } from './sub-program/sub-app.service';
import { picX } from '../lib/pic';
import { EXAMPLES } from '../examples.registry';
import { routes } from '../app.routes';

describe('merge_sort', () => {
  it('merges both files on ascending customer id', () => {
    const merged = mergeCustomerFiles(EAST_CUSTOMERS, WEST_CUSTOMERS, true);
    expect(merged.map((c) => c.customerId)).toEqual([1, 3, 5, 10, 24, 25, 30, 50, 75, 85, 999]);
  });

  it('sorts by descending contract id', () => {
    const sorted = sortByContractIdDesc(mergeCustomerFiles(EAST_CUSTOMERS, WEST_CUSTOMERS, true));
    expect(sorted[0].contractId).toBe(12323);
    expect(sorted.at(-1)?.contractId).toBe(247);
  });

  it('formats the 135-byte fixed record', () => {
    const line = toFixedRecord(EAST_CUSTOMERS[0]);
    expect(line.length).toBe(135);
    expect(line.startsWith('00001last-1')).toBe(true);
  });

  it('renders the sorted table', async () => {
    const fixture = TestBed.configureTestingModule({
      imports: [MergeSort],
      providers: [provideRouter([])],
    }).createComponent(MergeSort);
    await fixture.whenStable();
    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '[data-testid="sorted"] tbody tr',
    );
    expect(rows.length).toBe(11);
    expect(rows[0].textContent).toContain('12323');
  });
});

describe('is_numeric', () => {
  it('matches the three COBOL approaches', () => {
    expect(numericChecks('123').map((c) => c.numeric)).toEqual([false, true, true]);
    expect(numericChecks('1234567890').map((c) => c.numeric)).toEqual([true, true, true]);
    expect(numericChecks('12a').map((c) => c.numeric)).toEqual([false, false, false]);
    expect(numericChecks('123').map((c) => c.stored)[1]).toBe('0000000123');
  });
});

describe('trim', () => {
  it('shows each trim mode', () => {
    const rows = trimRows('    hello world       ');
    expect(rows.map((r) => r.display)).toEqual([
      `--${picX('    hello world', 30)}--`,
      '--hello world--',
      `--${picX('hello world', 26)}--`,
      '--    hello world--',
    ]);
  });
});

describe('unstring examples', () => {
  it('reproduces the COBOL output', () => {
    const [ex1, ex2, ex3, ex4, ex5, ex6] = unstringExamples();
    expect(ex1.lines[0].trim()).toBe('PART1: Hello');
    expect(ex2.lines).toContain('ERROR: OVERFLOW');
    expect(ex2.lines).toContain('POINTER: 31');
    expect(ex3.lines[0]).toBe('Successfully unstrung.');
    expect(ex4.lines.filter((l) => l.startsWith('VALUE:')).map((l) => l.slice(7).trim())).toEqual([
      'A',
      'B',
      'CD',
      'E%FG',
      'HIJ',
      'KL',
      'MN',
      'OP#QR',
      'ST',
    ]);
    expect(ex5.lines.at(-1)).toBe('FIELDS FILLED: 06');
    expect(ex6.lines).toEqual(['PART 1: 123', 'PART 2: 456', 'PART 3: 012']);
  });
});

describe('search', () => {
  it('finds items with binary and sequential search', () => {
    expect(searchById1(2).index).toBe(1);
    expect(searchById1(9).index).toBe(-1);
    expect(searchByAllKeys(3, 103, 498).index).toBe(2);
    expect(searchByAllKeys(3, 103, 499).index).toBe(-1);
    expect(searchUnkeyed(1)).toEqual({ index: 2, comparisons: 3 });
  });
});

describe('comp_test', () => {
  it('shows COMP, display and edited forms', () => {
    expect(representations(24)).toEqual({
      value: 24,
      comp: '024',
      compBytes: '00 18',
      display: '024',
      edited: ' 24',
    });
  });
});

describe('redefines', () => {
  it('splits a corp name written into a person record', () => {
    const third = sampleCustomers()[2].toCustomer();
    expect(third.type).toBe('person');
    if (third.type === 'person') {
      expect(third.firstName).toBe('SET CORP V');
      expect(third.lastName.trim()).toBe('ALUE');
    }
  });

  it('reinterprets bytes across types', () => {
    expect(dataTypeViews({ float: 12345.63 }).asFloat).toBe(12345.63);
    expect(dataTypeViews({ text: 'ABC123' }).asText).toBe('ABC123    ');
  });
});

describe('sub_program', () => {
  it('keeps working storage until cancel and honours BY CONTENT / BY REFERENCE', () => {
    const service = new SubAppService();
    const items = { item1: picX('a', 10), item2: picX('b', 10) };
    service.call(items, 'content');
    expect(items.item1.trim()).toBe('a');
    const second = service.call(items, 'reference');
    expect(second).toContain(`  ws-test-item-1: ${picX('a', 10)}`);
    expect(items.item1.trim()).toBe('replace1');
    service.cancel();
    const third = service.call(items, 'reference');
    expect(third[2]).toBe(`  ws-test-item-1: ${picX('', 10)}`);
  });
});

describe('registry and routes', () => {
  it('has a lazy route for every example', () => {
    expect(EXAMPLES.length).toBe(19);
    for (const example of EXAMPLES) {
      expect(routes.some((r) => r.path === example.path && r.loadComponent)).toBe(true);
    }
  });

  it('loads every example component', async () => {
    for (const example of EXAMPLES) {
      expect(await example.load()).toBeTruthy();
    }
  });
});
