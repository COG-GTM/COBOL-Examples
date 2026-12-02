import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { DEFAULT_CUSTOMERS, compBytes, dispBytes, hex, nameStorage, run, type Customer } from './logic.ts'

export default function RedefinesPage() {
  const [customers, setCustomers] = useState<Customer[]>(DEFAULT_CUSTOMERS)
  const [dispText, setDispText] = useState('ABC123')
  const [compText, setCompText] = useState('12345.63')
  const compValid = compText.trim() !== '' && Number.isFinite(Number(compText))

  const update = (index: number, change: Partial<Customer>) =>
    setCustomers((current) => current.map((c, i) => (i === index ? { ...c, ...change } : c)))

  return (
    <ExamplePage slug="redifines">
      <h3>Customer records</h3>
      <p>
        <code>ws-corp-name</code> REDEFINES <code>ws-customer-name</code>: the 10-character first name
        and 20-character last name share the same 30 bytes as the corp name.
      </p>
      {customers.map((customer, i) => (
        <fieldset key={i} className="panel" aria-label={`Customer ${i + 1}`}>
          <legend>Customer {i + 1}</legend>
          <label className="field">
            Customer type
            <select
              value={customer.type}
              onChange={(e) => update(i, { type: e.target.value as Customer['type'] })}
            >
              <option value="person">PERSON (1)</option>
              <option value="corp">CORP (2)</option>
            </select>
          </label>
          <label className="field">
            Move the name into
            <select
              value={customer.nameEntry}
              onChange={(e) => update(i, { nameEntry: e.target.value as Customer['nameEntry'] })}
            >
              <option value="first-last">ws-customer-first-name / last-name</option>
              <option value="corp">ws-corp-name</option>
            </select>
          </label>
          {customer.nameEntry === 'first-last' ? (
            <>
              <label className="field">
                First name (PIC X(10))
                <input value={customer.firstName} onChange={(e) => update(i, { firstName: e.target.value })} />
              </label>
              <label className="field">
                Last name (PIC X(20))
                <input value={customer.lastName} onChange={(e) => update(i, { lastName: e.target.value })} />
              </label>
            </>
          ) : (
            <label className="field">
              Corp name (PIC X(30))
              <input value={customer.corpName} onChange={(e) => update(i, { corpName: e.target.value })} />
            </label>
          )}
          <label className="field">
            Street (PIC X(20))
            <input value={customer.street} onChange={(e) => update(i, { street: e.target.value })} />
          </label>
          <label className="field">
            State (PIC XX)
            <input value={customer.state} onChange={(e) => update(i, { state: e.target.value })} />
          </label>
          <label className="field">
            Zip (PIC 9(5))
            <input
              inputMode="numeric"
              value={customer.zip}
              onChange={(e) => update(i, { zip: e.target.value.replace(/\D/g, '') })}
            />
          </label>
          <p>
            Shared name storage: <code>[{nameStorage(customer).slice(0, 10)}|{nameStorage(customer).slice(10)}]</code>
          </p>
        </fieldset>
      ))}

      <h3>Text vs. COMP-2</h3>
      <p>
        <code>ws-data-comp-value</code> COMP-2 REDEFINES the first 8 bytes of{' '}
        <code>ws-data-disp-value</code> PIC X(10).
      </p>
      <label className="field">
        Value moved to ws-data-disp-value (record 1)
        <input value={dispText} onChange={(e) => setDispText(e.target.value)} />
      </label>
      <p>
        Bytes: <code>{hex(dispBytes(dispText))}</code>
      </p>
      <label className="field">
        Value moved to ws-data-comp-value (record 2)
        <input inputMode="decimal" value={compText} onChange={(e) => setCompText(e.target.value)} />
      </label>
      {compValid ? (
        <p>
          Bytes: <code>{hex(compBytes(Number(compText)))}</code>
        </p>
      ) : (
        <p className="notice">Enter a number to move into the COMP-2 field.</p>
      )}
      <Console lines={run(customers, dispText, compValid ? compText : null)} />
    </ExamplePage>
  )
}
