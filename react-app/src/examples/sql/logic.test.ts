import seedSql from '../../../../sql/create_test_db.sql?raw'
import {
  SEED_ACCOUNTS,
  answerSearchAgain,
  buildSearchValue,
  displayAccountResults,
  displaySignedBinary,
  fetchAllAccounts,
  fetchDisabledAccounts,
  fetchQueryAccounts,
  insertAccount,
  likeMatcher,
  runMenuChoice,
  setEnabled,
  startProgram,
} from './logic.ts'

// Captured from cobc 3.1.2: display-account-results run over the rows create_test_db.sql inserts
// (phone numbers are fetched into PIC X(10), so 11-digit numbers lose their last digit).
const HEADER = [
  ' ',
  'ACCOUNTS:',
  ' ',
  ' ID   | First    | Last     | Phone      | Address                | Enabled ',
  '------|----------|----------|------------|------------------------|---------',
]
const ROWS = [
  '00001 | John     | Tester   | 1555555010 | 123 Fake St, Nowhere   | Y',
  '00002 | Mike     | Tester1  | 1555555012 | 122 Real St, Nowhere   | Y',
  '00003 | Mary     | Tester2  | 1555555013 | 121 ABC St, Nowhere    | Y',
  '00004 | Jack     | Tester3  | 1555555014 | 120 Rock St, Nowhere   | Y',
  '00005 | Bob      | Tester4  | 1555555015 | 119 Truck St, Nowhere  | N',
  '00006 | Paula    | Tester5  | 1555550165 | 118 Car St, Nowhere    | N',
  '00007 | James    | Tester6  | 1555550176 | 117 Land St, Nowhere   | Y',
  '00008 | Jane     | Tester7  | 1555550187 | 116 Sea St, Nowhere    | Y',
  '00009 | Bill     | Tester8  | 1555550198 | 115 Dock St, Nowhere   | N',
  '00010 | Lucy     | Tester9  | 1555550209 | 114 Beach St, Nowhere  | Y',
  '00011 | Richard  | Tester10 | 1555550210 | 113 Water St, Nowhere  | Y',
]

const ids = (rows: readonly { id: number }[]) => rows.map((row) => row.id)

describe('display-account-results', () => {
  it('prints every account exactly like the COBOL program', () => {
    expect(displayAccountResults(fetchAllAccounts(SEED_ACCOUNTS))).toEqual([...HEADER, ...ROWS])
  })

  it('prints only the header when the cursor returns no rows', () => {
    expect(displayAccountResults([])).toEqual(HEADER)
  })
})

describe('cursors', () => {
  it('uses the same seed rows as create_test_db.sql in insertion order', () => {
    const inserts = [...seedSql.matchAll(/\bINSERT\s+INTO\s+accounts\s*\([^)]*\)\s*VALUES\s*([^;]+);/gi)]
    const rows = inserts.map(([, values], index) => {
      const fields = [...values.matchAll(/'((?:''|[^'])*)'/g)].map(([, text]) => text.replaceAll("''", "'"))
      expect(fields).toHaveLength(5)
      const [firstName, lastName, phone, address, isEnabled] = fields
      return { id: index + 1, firstName, lastName, phone, address, isEnabled }
    })
    expect(rows).toEqual(SEED_ACCOUNTS)
  })

  // Expected ids come from running the same SELECTs against create_test_db.sql in PostgreSQL.
  it('ACCOUNT-DISABLED-CUR returns rows with IS_ENABLED = N', () => {
    expect(ids(fetchDisabledAccounts(SEED_ACCOUNTS))).toEqual([5, 6, 9])
  })

  it.each([
    ['%Tester1%', [2, 11]],
    ['%sea%', []],
    ['%Sea%', [8]],
    ['%0100%', [1]],
    ['%%', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
    ['%_ichard%', [11]],
    ['%Rock St%', [4]],
  ])('ACCOUNT-QUERY-CUR with LIKE %s', (pattern, expected) => {
    expect(ids(fetchQueryAccounts(SEED_ACCOUNTS, pattern))).toEqual(expected)
  })

  it('orders by id', () => {
    const shuffled = [...SEED_ACCOUNTS].reverse()
    expect(ids(fetchAllAccounts(shuffled))).toEqual(ids(SEED_ACCOUNTS))
  })
})

describe('buildSearchValue trimming', () => {
  it('trims only spaces, like COBOL TRIM', () => {
    expect(buildSearchValue('  \u00a0 ').text.trimEnd()).toBe('%\u00a0%')
    expect(buildSearchValue('\tBob').length).toBe(6)
  })
})

describe('likeMatcher', () => {
  it('treats regular expression characters literally and honours backslash escapes', () => {
    expect(likeMatcher('a.c')('abc')).toBe(false)
    expect(likeMatcher('100\\%')('100%')).toBe(true)
    expect(likeMatcher('100\\%')('1000')).toBe(false)
  })

  it('handles wildcard-heavy patterns without catastrophic backtracking', () => {
    // A regex translation of this 48-character search takes seconds on a 48-character value.
    const search = buildSearchValue(`${'a%'.repeat(23)}b`)
    const started = performance.now()
    expect(likeMatcher(search.text.slice(0, search.length))('a'.repeat(48))).toBe(false)
    expect(performance.now() - started).toBeLessThan(1000)
    expect(likeMatcher('%a%b%')('xxaxxbxx')).toBe(true)
    expect(likeMatcher('a_c')('abbc')).toBe(false)
    expect(likeMatcher('%')('')).toBe(true)
  })
})

describe('search value', () => {
  // Captured from cobc 3.1.2 running the query-accounts STRING / STORED-CHAR-LENGTH statements.
  it('trims the input and wraps it in wildcards', () => {
    expect(buildSearchValue('  Sea  ')).toEqual({ text: '%Sea%'.padEnd(50), length: 5 })
    expect(displaySignedBinary(5)).toBe('+00005')
  })

  it('becomes %% for an empty search', () => {
    expect(buildSearchValue('')).toEqual({ text: '%%'.padEnd(50), length: 2 })
  })

  it('keeps 48 characters of input', () => {
    const value = buildSearchValue('a'.repeat(60))
    expect(value.text).toBe(`%${'a'.repeat(48)}%`)
    expect(value.length).toBe(50)
  })
})

describe('menu', () => {
  it('starts with the banner and menu', () => {
    expect(startProgram()).toEqual([
      ' ',
      'COBOL SQL DB Example Program',
      '----------------------------',
      ' ',
      ' ',
      '1) Display all accounts',
      '2) Display disabled accounts',
      '3) Query accounts',
      '4) Exit',
    ])
  })

  it('runs a query and stops at the search-again prompt', () => {
    const lines = runMenuChoice(SEED_ACCOUNTS, { choice: '3', search: 'Tester1' })
    expect(lines.slice(0, 5)).toEqual([
      'Selection: 3',
      ' ',
      'Enter search value: Tester1',
      `Search value: ${'%Tester1%'.padEnd(50)}`,
      'Length: +00009',
    ])
    expect(lines).toContain(ROWS[1])
    expect(lines).toContain(ROWS[10])
    expect(lines.at(-1)).toBe('Search again? (Y/[N]) ')
  })

  it('searches again on Y and returns to the menu on N', () => {
    const again = answerSearchAgain(SEED_ACCOUNTS, 'Y', 'Sea')
    expect(again.slice(0, 3)).toEqual(['Search again? (Y/[N]) Y', ' ', 'Enter search value: Sea'])
    expect(again).toContain(ROWS[7])
    expect(again.at(-1)).toBe('Search again? (Y/[N]) ')
    const back = answerSearchAgain(SEED_ACCOUNTS, 'N', 'Sea')
    expect(back[0]).toBe('Search again? (Y/[N]) N')
    expect(back.at(-1)).toBe('4) Exit')
  })

  it('disconnects on exit', () => {
    expect(runMenuChoice(SEED_ACCOUNTS, { choice: '4' })).toEqual(['Selection: 4', 'Disconnected.', ' '])
  })
})

describe('table edits', () => {
  it('inserts with the next serial id and toggles IS_ENABLED', () => {
    const added = insertAccount(SEED_ACCOUNTS, 12, {
      firstName: 'Ann',
      lastName: 'Tester11',
      phone: '1555550221',
      address: '112 Lake St, Nowhere',
      isEnabled: 'N',
    })
    expect(ids(fetchDisabledAccounts(added))).toEqual([5, 6, 9, 12])
    expect(ids(fetchDisabledAccounts(setEnabled(added, 5, 'Y')))).toEqual([6, 9, 12])
  })
})
