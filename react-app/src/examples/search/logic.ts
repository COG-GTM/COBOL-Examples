import { acceptPic9, picX, pic9 } from '../../cobol/fields.ts'

export interface Item {
  id1: number
  id2: number
  id3: number
  name: string
  date: string
}

export interface NoKeyItem {
  id: number
  value: string
}

/** ws-item-table: ascending key id-1, id-2, descending key id-3 (sorted, as SEARCH ALL requires). */
export const ITEMS: Item[] = [
  { id1: 1, id2: 101, id3: 500, name: 'test item 1', date: '2021/01/01' },
  { id1: 2, id2: 102, id3: 499, name: 'test item 2', date: '2021/02/02' },
  { id1: 3, id2: 103, id3: 498, name: 'test item 3', date: '2021/03/03' },
]

/** ws-no-key-item-table: no key, not sorted. */
export const NO_KEY_ITEMS: NoKeyItem[] = [
  { id: 2, value: 'Value of id 2.' },
  { id: 3, value: 'Value of id 3.' },
  { id: 1, value: 'Value of id 1.' },
]

export interface SearchInputs {
  binaryId1: string
  allId1: string
  allId2: string
  allId3: string
  sequentialId: string
}

export const DEFAULT_INPUTS: SearchInputs = {
  binaryId1: '3',
  allId1: '2',
  allId2: '102',
  allId3: '499',
  sequentialId: '1',
}

/** Compares a row's keys with the wanted values in key order: <0 if the row sorts before them. */
type KeyCompare = (item: Item) => number

export interface SearchResult {
  index: number | null
  probes: number[]
}

/** SEARCH ALL: binary search over the sorted table. */
export function searchAll(table: Item[], compare: KeyCompare): SearchResult {
  const probes: number[] = []
  let low = 0
  let high = table.length - 1
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    probes.push(mid)
    const order = compare(table[mid])
    if (order === 0) return { index: mid, probes }
    if (order < 0) low = mid + 1
    else high = mid - 1
  }
  return { index: null, probes }
}

/** SEARCH: sequential search starting at idx-2 = 1. */
export function searchSequential(table: NoKeyItem[], id: number): SearchResult {
  const probes: number[] = []
  for (let i = 0; i < table.length; i++) {
    probes.push(i)
    if (table[i].id === id) return { index: i, probes }
  }
  return { index: null, probes }
}

const byId1 =
  (id1: number): KeyCompare =>
  (item) =>
    item.id1 - id1

/** Ascending id-1, ascending id-2, then descending id-3, as the table's KEY clauses declare. */
export const byAllKeys =
  (id1: number, id2: number, id3: number): KeyCompare =>
  (item) =>
    item.id1 - id1 || item.id2 - id2 || id3 - item.id3

function foundItem(item: Item): string[] {
  return [
    ' Record found:',
    '----------------',
    `Item id-1: ${pic9(item.id1, 4)}`,
    `Item id-2: ${pic9(item.id2, 4)}`,
    `Item id-3: ${pic9(item.id3, 4)}`,
    `Item Name: ${picX(item.name, 16)}`,
    `Item Date: ${item.date}`,
    ' ',
  ]
}

export function binarySearch(input: string): SearchResult {
  return searchAll(ITEMS, byId1(acceptPic9(input, 4)))
}

export function allKeysSearch(id1: string, id2: string, id3: string): SearchResult {
  return searchAll(ITEMS, byAllKeys(acceptPic9(id1, 4), acceptPic9(id2, 4), acceptPic9(id3, 4)))
}

export function sequentialSearch(input: string): SearchResult {
  return searchSequential(NO_KEY_ITEMS, acceptPic9(input, 4))
}

export function run(inputs: SearchInputs): string[] {
  const separator = '=================================================='
  const lines = [' ', separator, 'Searching keyed table using binary search.']
  lines.push(`Enter id-1 to search for: ${inputs.binaryId1}`)
  const first = binarySearch(inputs.binaryId1).index
  lines.push(...(first === null ? ['Item not found.'] : foundItem(ITEMS[first])))

  lines.push(' ', separator, 'Searching again with all required ids matching.')
  lines.push(
    `Enter id-1 to search for: ${inputs.allId1}`,
    `Enter id-2 to search for: ${inputs.allId2}`,
    `Enter id-3 to search for: ${inputs.allId3}`,
  )
  const second = allKeysSearch(inputs.allId1, inputs.allId2, inputs.allId3).index
  lines.push(...(second === null ? ['Item not found.'] : foundItem(ITEMS[second])))

  lines.push(' ', separator, 'Searching not keyed table using sequential search.')
  lines.push(`Enter id: ${inputs.sequentialId}`)
  const third = sequentialSearch(inputs.sequentialId).index
  if (third === null) {
    lines.push('Item not found.')
  } else {
    const item = NO_KEY_ITEMS[third]
    lines.push(
      ' Record found:',
      '---------------',
      `   ws-no-key-id: ${pic9(item.id, 4)}`,
      `ws-no-key-value: ${picX(item.value, 25)}`,
      ' ',
    )
  }
  lines.push(' ')
  return lines
}
