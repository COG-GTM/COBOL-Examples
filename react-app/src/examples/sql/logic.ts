import { pic9, picX } from '../../cobol/fields.ts'

/** One row of the ACCOUNTS table from sql/create_test_db.sql (timestamp columns are never displayed). */
export interface Account {
  id: number
  firstName: string
  lastName: string
  phone: string
  address: string
  isEnabled: 'Y' | 'N'
}

export type NewAccount = Omit<Account, 'id'>

/** The rows inserted by sql/create_test_db.sql, with the ids the serial column assigns. */
export const SEED_ACCOUNTS: readonly Account[] = [
  { id: 1, firstName: 'John', lastName: 'Tester', phone: '15555550100', address: '123 Fake St, Nowhere', isEnabled: 'Y' },
  { id: 2, firstName: 'Mike', lastName: 'Tester1', phone: '15555550121', address: '122 Real St, Nowhere', isEnabled: 'Y' },
  { id: 3, firstName: 'Mary', lastName: 'Tester2', phone: '15555550132', address: '121 ABC St, Nowhere', isEnabled: 'Y' },
  { id: 4, firstName: 'Jack', lastName: 'Tester3', phone: '15555550143', address: '120 Rock St, Nowhere', isEnabled: 'Y' },
  { id: 5, firstName: 'Bob', lastName: 'Tester4', phone: '15555550154', address: '119 Truck St, Nowhere', isEnabled: 'N' },
  { id: 6, firstName: 'Paula', lastName: 'Tester5', phone: '1555550165', address: '118 Car St, Nowhere', isEnabled: 'N' },
  { id: 7, firstName: 'James', lastName: 'Tester6', phone: '1555550176', address: '117 Land St, Nowhere', isEnabled: 'Y' },
  { id: 8, firstName: 'Jane', lastName: 'Tester7', phone: '1555550187', address: '116 Sea St, Nowhere', isEnabled: 'Y' },
  { id: 9, firstName: 'Bill', lastName: 'Tester8', phone: '1555550198', address: '115 Dock St, Nowhere', isEnabled: 'N' },
  { id: 10, firstName: 'Lucy', lastName: 'Tester9', phone: '1555550209', address: '114 Beach St, Nowhere', isEnabled: 'Y' },
  { id: 11, firstName: 'Richard', lastName: 'Tester10', phone: '1555550210', address: '113 Water St, Nowhere', isEnabled: 'Y' },
]

/** ws-account-record OCCURS 0 TO 100 TIMES: the most rows one cursor pass can hold. */
export const MAX_RESULT_ROWS = 100

/** ACCOUNT-ALL-CUR: every account, ORDER BY ID. */
export function fetchAllAccounts(accounts: readonly Account[]): Account[] {
  return byId(accounts)
}

/** ACCOUNT-DISABLED-CUR: WHERE IS_ENABLED = 'N' ORDER BY ID. */
export function fetchDisabledAccounts(accounts: readonly Account[]): Account[] {
  return byId(accounts.filter((account) => account.isEnabled === 'N'))
}

/**
 * ACCOUNT-QUERY-CUR: FIRST_NAME, LAST_NAME, PHONE or ADDRESS LIKE :ws-search-value, ORDER BY ID.
 * `searchValue` is the pattern itself (already wrapped in '%'), see buildSearchValue.
 */
export function fetchQueryAccounts(accounts: readonly Account[], searchValue: string): Account[] {
  const matches = likeMatcher(searchValue)
  return byId(
    accounts.filter((a) => [a.firstName, a.lastName, a.phone, a.address].some((column) => matches(column))),
  )
}

export interface SearchValue {
  /** ws-search-value-text, PIC X(50). */
  text: string
  /** ws-search-value-len, the length passed to the database. */
  length: number
}

/**
 * The query-accounts paragraph: ACCEPT into PIC X(48), STRING '%' TRIM(...) '%' INTO PIC X(50),
 * then STORED-CHAR-LENGTH for the length so trailing spaces are not part of the pattern.
 */
export function buildSearchValue(input: string): SearchValue {
  const accepted = picX(input, 48)
  const text = picX(`%${accepted.replace(/^ +| +$/g, '')}%`, 50)
  return { text, length: text.replace(/ +$/, '').length }
}

type LikeToken = { kind: 'any' } | { kind: 'one' } | { kind: 'char'; ch: string }

/** PostgreSQL LIKE: case-sensitive, '%' any run, '_' any one character, '\' escapes the next one. */
export function likeMatcher(pattern: string): (value: string) => boolean {
  const chars = Array.from(pattern)
  const tokens: LikeToken[] = []
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (ch === '\\' && i + 1 < chars.length) tokens.push({ kind: 'char', ch: chars[++i] })
    else if (ch === '%') tokens.push({ kind: 'any' })
    else if (ch === '_') tokens.push({ kind: 'one' })
    else tokens.push({ kind: 'char', ch })
  }
  // Greedy wildcard matching that backtracks only to the last '%', so it stays O(text * pattern).
  return (value) => {
    const text = Array.from(value)
    let t = 0
    let p = 0
    let lastAny = -1
    let resumeAt = 0
    while (t < text.length) {
      const token = tokens[p]
      if (token && token.kind === 'any') {
        lastAny = p++
        resumeAt = t
      } else if (token && (token.kind === 'one' || token.ch === text[t])) {
        t++
        p++
      } else if (lastAny >= 0) {
        p = lastAny + 1
        t = ++resumeAt
      } else return false
    }
    while (tokens[p]?.kind === 'any') p++
    return p === tokens.length
  }
}

/** The display-account-results paragraph. */
export function displayAccountResults(rows: readonly Account[]): string[] {
  return [
    ' ',
    'ACCOUNTS:',
    ' ',
    ' ID   | First    | Last     | Phone      | Address                | Enabled ',
    '------|----------|----------|------------|------------------------|---------',
    ...rows.slice(0, MAX_RESULT_ROWS).map((a) =>
      [pic9(a.id, 5), picX(a.firstName, 8), picX(a.lastName, 8), picX(a.phone, 10), picX(a.address, 22), a.isEnabled].join(
        ' | ',
      ),
    ),
  ]
}

/** DISPLAY of ws-search-value-len, a PIC S9(4) COMP-5 field: sign plus five digits. */
export function displaySignedBinary(value: number): string {
  return `${value < 0 ? '-' : '+'}${pic9(value, 5)}`
}

export const BANNER: readonly string[] = [' ', 'COBOL SQL DB Example Program', '----------------------------', ' ']

export const MENU: readonly string[] = [
  ' ',
  '1) Display all accounts',
  '2) Display disabled accounts',
  '3) Query accounts',
  '4) Exit',
]

export type MenuAction = { choice: '1' | '2' } | { choice: '3'; search: string } | { choice: '4' }

export const SEARCH_AGAIN_PROMPT = 'Search again? (Y/[N]) '

/**
 * Console lines for one pass through the main menu, starting with the echoed "Selection:" prompt.
 * A query stops at the "Search again?" prompt; answer it with answerSearchAgain.
 */
export function runMenuChoice(accounts: readonly Account[], action: MenuAction): string[] {
  const selection = `Selection: ${action.choice}`
  switch (action.choice) {
    case '1':
      return [selection, ...displayAccountResults(fetchAllAccounts(accounts)), ...MENU]
    case '2':
      return [selection, ...displayAccountResults(fetchDisabledAccounts(accounts)), ...MENU]
    case '3':
      return [selection, ...runQuery(accounts, action.search)]
    case '4':
      return [selection, 'Disconnected.', ' ']
  }
}

/** One pass of the query-accounts loop, ending at the "Search again?" prompt. */
function runQuery(accounts: readonly Account[], search: string): string[] {
  const value = buildSearchValue(search)
  return [
    ' ',
    `Enter search value: ${search}`,
    `Search value: ${value.text}`,
    `Length: ${displaySignedBinary(value.length)}`,
    ...displayAccountResults(fetchQueryAccounts(accounts, value.text.slice(0, value.length))),
    ' ',
    SEARCH_AGAIN_PROMPT,
  ]
}

/**
 * Console lines that replace the pending "Search again?" prompt: Y loops back to "Enter search
 * value:" with `search`, N leaves query-accounts and shows the main menu.
 */
export function answerSearchAgain(accounts: readonly Account[], answer: 'Y' | 'N', search: string): string[] {
  const echoed = `${SEARCH_AGAIN_PROMPT}${answer}`
  return answer === 'Y' ? [echoed, ...runQuery(accounts, search)] : [echoed, ...MENU]
}

/** Lines shown when the program starts and connects, ending at the first menu. */
export function startProgram(): string[] {
  return [...BANNER, ...MENU]
}

/** INSERT INTO accounts ...: the serial id is one past the highest id ever handed out. */
export function insertAccount(accounts: readonly Account[], nextId: number, row: NewAccount): Account[] {
  return [...accounts, { ...row, id: nextId }]
}

export function setEnabled(accounts: readonly Account[], id: number, isEnabled: 'Y' | 'N'): Account[] {
  return accounts.map((account) => (account.id === id ? { ...account, isEnabled } : account))
}

function byId(accounts: readonly Account[]): Account[] {
  return [...accounts].sort((a, b) => a.id - b.id)
}
