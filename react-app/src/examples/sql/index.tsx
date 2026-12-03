import { useState, type FormEvent } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import {
  SEED_ACCOUNTS,
  answerSearchAgain,
  insertAccount,
  runMenuChoice,
  setEnabled,
  startProgram,
  type Account,
  type MenuAction,
  type NewAccount,
} from './logic.ts'
import './sql.css'

const EMPTY_ROW: NewAccount = { firstName: '', lastName: '', phone: '', address: '', isEnabled: 'Y' }
const TEXT_COLUMNS = [
  ['firstName', 'First name'],
  ['lastName', 'Last name'],
  ['phone', 'Phone'],
  ['address', 'Address'],
] as const

export default function Page() {
  const [accounts, setAccounts] = useState<Account[]>(() => [...SEED_ACCOUNTS])
  const [nextId, setNextId] = useState(SEED_ACCOUNTS.length + 1)
  const [draft, setDraft] = useState<NewAccount>(EMPTY_ROW)
  const [search, setSearch] = useState('Tester1')
  const [lines, setLines] = useState(startProgram)
  const [mode, setMode] = useState<'menu' | 'search-again' | 'exited'>('menu')

  const run = (action: MenuAction) => {
    setLines((previous) => [...previous, ...runMenuChoice(accounts, action)])
    if (action.choice === '3') setMode('search-again')
    if (action.choice === '4') setMode('exited')
  }

  const answer = (choice: 'Y' | 'N') => {
    setLines((previous) => [...previous.slice(0, -1), ...answerSearchAgain(accounts, choice, search)])
    if (choice === 'N') setMode('menu')
  }

  const restart = () => {
    setLines(startProgram())
    setMode('menu')
  }

  const searchField = (
    <label className="field">
      Search value
      <input value={search} maxLength={48} onChange={(e) => setSearch(e.target.value)} />
    </label>
  )

  const insert = (event: FormEvent) => {
    event.preventDefault()
    setAccounts(insertAccount(accounts, nextId, draft))
    setNextId(nextId + 1)
    setDraft(EMPTY_ROW)
  }

  const reset = () => {
    setAccounts([...SEED_ACCOUNTS])
    setNextId(SEED_ACCOUNTS.length + 1)
  }

  const canInsert = TEXT_COLUMNS.every(([key]) => draft[key].trim() !== '')

  return (
    <ExamplePage slug="sql">
      <p className="notice">
        The PostgreSQL database is replaced by an in-browser ACCOUNTS table seeded from{' '}
        <code>create_test_db.sql</code>. Edit it below, then run the program&apos;s menu against it.
      </p>

      <h3 className="sql-section-title">ACCOUNTS table</h3>
      <form className="sql-table-wrap" onSubmit={insert} aria-label="Accounts table">
        <table className="sql-table">
          <thead>
            <tr>
              <th>ID</th>
              {TEXT_COLUMNS.map(([key, label]) => (
                <th key={key}>{label}</th>
              ))}
              <th>Enabled</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.id}>
                <td>{account.id}</td>
                {TEXT_COLUMNS.map(([key]) => (
                  <td key={key}>{account[key]}</td>
                ))}
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Account ${account.id} enabled`}
                    checked={account.isEnabled === 'Y'}
                    onChange={(e) => setAccounts(setEnabled(accounts, account.id, e.target.checked ? 'Y' : 'N'))}
                  />
                </td>
              </tr>
            ))}
            <tr>
              <td>{nextId}</td>
              {TEXT_COLUMNS.map(([key, label]) => (
                <td key={key}>
                  <input
                    aria-label={`New ${label.toLowerCase()}`}
                    value={draft[key]}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                  />
                </td>
              ))}
              <td>
                <input
                  type="checkbox"
                  aria-label="New account enabled"
                  checked={draft.isEnabled === 'Y'}
                  onChange={(e) => setDraft({ ...draft, isEnabled: e.target.checked ? 'Y' : 'N' })}
                />
              </td>
            </tr>
          </tbody>
        </table>
        <div className="sql-menu">
          <button type="submit" disabled={!canInsert}>
            Insert account
          </button>
          <button type="button" onClick={reset}>
            Reset table
          </button>
        </div>
      </form>

      <h3 className="sql-section-title">Program menu</h3>
      {mode === 'menu' && (
        <div className="sql-menu" role="group" aria-label="Menu">
          <button type="button" onClick={() => run({ choice: '1' })}>
            1) Display all accounts
          </button>
          <button type="button" onClick={() => run({ choice: '2' })}>
            2) Display disabled accounts
          </button>
          {searchField}
          <button type="button" onClick={() => run({ choice: '3', search })}>
            3) Query accounts
          </button>
          <button type="button" onClick={() => run({ choice: '4' })}>
            4) Exit
          </button>
        </div>
      )}
      {mode === 'search-again' && (
        <div className="sql-menu" role="group" aria-label="Search again?">
          {searchField}
          <button type="button" onClick={() => answer('Y')}>
            Y) Search again
          </button>
          <button type="button" onClick={() => answer('N')}>
            N) Back to menu
          </button>
        </div>
      )}
      {mode === 'exited' && (
        <div className="sql-menu">
          <button type="button" onClick={restart}>
            Run again
          </button>
        </div>
      )}
      <Console lines={lines} />
    </ExamplePage>
  )
}
