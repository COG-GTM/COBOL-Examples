import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { DEFAULT_RECORD, run, type JsonRecord } from './logic.ts'

export function RecordFields({ record, onChange }: { record: JsonRecord; onChange: (record: JsonRecord) => void }) {
  return (
    <>
      <label className="field">
        ws-record-name (PIC X(10))
        <input value={record.name} onChange={(e) => onChange({ ...record, name: e.target.value })} />
      </label>
      <label className="field">
        ws-record-value (PIC X(10))
        <input value={record.value} onChange={(e) => onChange({ ...record, value: e.target.value })} />
      </label>
      <label className="field">
        ws-record-blank (PIC X(10))
        <input value={record.blank} onChange={(e) => onChange({ ...record, blank: e.target.value })} />
      </label>
      <label className="field">
        ws-record-flag (PIC X(5))
        <select
          value={record.enabled ? 'true' : 'false'}
          onChange={(e) => onChange({ ...record, enabled: e.target.value === 'true' })}
        >
          <option value="true">SET ws-record-flag-enabled ("true")</option>
          <option value="false">SET ws-record-flag-disabled ("false")</option>
        </select>
      </label>
    </>
  )
}

export default function JsonGeneratePage() {
  const [record, setRecord] = useState<JsonRecord>(DEFAULT_RECORD)
  return (
    <ExamplePage slug="json_generate">
      <RecordFields record={record} onChange={setRecord} />
      <Console lines={run(record)} />
    </ExamplePage>
  )
}
