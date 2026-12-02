import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import {
  DEFAULT_INPUTS,
  ITEMS,
  NO_KEY_ITEMS,
  allKeysSearch,
  binarySearch,
  run,
  sequentialSearch,
  type SearchInputs,
  type SearchResult,
} from './logic.ts'

function describe({ probes, index }: SearchResult): string {
  const visited = probes.map((i) => i + 1).join(', ')
  return `Rows checked: ${visited || 'none'}; ${index === null ? 'AT END' : `found at row ${index + 1}`}`
}

export default function SearchPage() {
  const [inputs, setInputs] = useState<SearchInputs>(DEFAULT_INPUTS)
  const field = (key: keyof SearchInputs, label: string) => (
    <label className="field">
      {label}
      <input inputMode="numeric" value={inputs[key]} onChange={(e) => setInputs({ ...inputs, [key]: e.target.value })} />
    </label>
  )

  return (
    <ExamplePage slug="search">
      <table>
        <caption>ws-item-table (ascending id-1, id-2; descending id-3)</caption>
        <thead>
          <tr>
            <th>Row</th>
            <th>id-1</th>
            <th>id-2</th>
            <th>id-3</th>
            <th>Name</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {ITEMS.map((item, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{item.id1}</td>
              <td>{item.id2}</td>
              <td>{item.id3}</td>
              <td>{item.name}</td>
              <td>{item.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table>
        <caption>ws-no-key-item-table (no key, unsorted)</caption>
        <thead>
          <tr>
            <th>Row</th>
            <th>id</th>
            <th>Value</th>
          </tr>
        </thead>
        <tbody>
          {NO_KEY_ITEMS.map((item, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{item.id}</td>
              <td>{item.value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>SEARCH ALL by id-1</h3>
      {field('binaryId1', 'Binary search id-1 (PIC 9(4))')}
      <p>{describe(binarySearch(inputs.binaryId1))}</p>

      <h3>SEARCH ALL by id-1, id-2 and id-3</h3>
      {field('allId1', 'All keys id-1 (PIC 9(4))')}
      {field('allId2', 'All keys id-2 (PIC 9(4))')}
      {field('allId3', 'All keys id-3 (PIC 9(4))')}
      <p>{describe(allKeysSearch(inputs.allId1, inputs.allId2, inputs.allId3))}</p>

      <h3>SEARCH (sequential) by id</h3>
      {field('sequentialId', 'Sequential search id (PIC 9(4))')}
      <p>{describe(sequentialSearch(inputs.sequentialId))}</p>

      <Console lines={run(inputs)} />
    </ExamplePage>
  )
}
