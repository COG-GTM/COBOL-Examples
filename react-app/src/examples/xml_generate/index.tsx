import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { RecordFields } from '../json_generate/index.tsx'
import { DEFAULT_RECORD, run, type XmlRecord } from './logic.ts'

export default function XmlGeneratePage() {
  const [record, setRecord] = useState<XmlRecord>(DEFAULT_RECORD)
  return (
    <ExamplePage slug="xml_generate">
      <p>Blank fields are left out (SUPPRESS WHEN SPACES); the flag is written as an attribute.</p>
      <RecordFields record={record} onChange={setRecord} />
      <Console lines={run(record)} />
    </ExamplePage>
  )
}
