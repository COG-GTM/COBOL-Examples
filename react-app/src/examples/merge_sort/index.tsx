import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { EAST_RECORDS, run, WEST_RECORDS, type CustomerRecord } from './logic.ts'
import './merge_sort.css'

// The record layout in file order: 9(5) x(50) x(50) 9(5) x(25).
const COLUMNS = [
  { key: 'id', label: 'Customer id', numeric: true },
  { key: 'lastName', label: 'Last name', numeric: false },
  { key: 'firstName', label: 'First name', numeric: false },
  { key: 'contractId', label: 'Contract id', numeric: true },
  { key: 'comment', label: 'Comment', numeric: false },
] as const

const EMPTY_RECORD: CustomerRecord = { id: 0, lastName: '', firstName: '', contractId: 0, comment: '' }

// Only the last five integer digits reach the PIC 9(5) field, so long plain integers are cut to
// 15 digits before parsing to avoid float rounding.
function toNumber(value: string): number {
  const plain = /^\s*\+?(\d+)(\.\d*)?\s*$/.exec(value)
  const number = plain ? Number(plain[1].slice(-15)) : Number(value)
  return Number.isFinite(number) ? Math.max(0, Math.trunc(number)) : 0
}

interface CustomerFileProps {
  name: string
  records: CustomerRecord[]
  onChange: (records: CustomerRecord[]) => void
}

function CustomerFile({ name, records, onChange }: CustomerFileProps) {
  const update = (index: number, changes: Partial<CustomerRecord>) =>
    onChange(records.map((record, i) => (i === index ? { ...record, ...changes } : record)))

  return (
    <section className="customer-file" aria-label={name}>
      <h3>{name}</h3>
      <table>
        <thead>
          <tr>
            {COLUMNS.map(({ key, label }) => (
              <th key={key}>{label}</th>
            ))}
            <th>
              <span hidden>Remove</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {records.map((record, index) => (
            <tr key={index}>
              {COLUMNS.map(({ key, label, numeric }) => (
                <td key={key}>
                  <input
                    type={numeric ? 'number' : 'text'}
                    min={numeric ? 0 : undefined}
                    aria-label={`${label}, record ${index + 1}`}
                    value={record[key]}
                    onChange={(e) =>
                      update(index, { [key]: numeric ? toNumber(e.target.value) : e.target.value })
                    }
                  />
                </td>
              ))}
              <td>
                <button
                  type="button"
                  className="secondary"
                  aria-label={`Remove record ${index + 1}`}
                  onClick={() => onChange(records.filter((_, i) => i !== index))}
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row-actions">
        <button type="button" onClick={() => onChange([...records, EMPTY_RECORD])}>
          Add record
        </button>
      </div>
    </section>
  )
}

export default function Page() {
  const [east, setEast] = useState(EAST_RECORDS)
  const [west, setWest] = useState(WEST_RECORDS)

  return (
    <ExamplePage slug="merge_sort">
      <p>
        Edit the records <code>create-test-data</code> writes. The program merges both files on
        customer id, then sorts the merged file on contract id, highest first.
      </p>
      <div className="customer-files">
        <CustomerFile name="test-file-1.txt" records={east} onChange={setEast} />
        <CustomerFile name="test-file-2.txt" records={west} onChange={setWest} />
      </div>
      <p>
        <button
          type="button"
          onClick={() => {
            setEast(EAST_RECORDS)
            setWest(WEST_RECORDS)
          }}
        >
          Reset to the program's test data
        </button>
      </p>
      <Console lines={run(east, west)} />
    </ExamplePage>
  )
}
