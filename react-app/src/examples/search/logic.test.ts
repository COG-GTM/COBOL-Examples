import { DEFAULT_INPUTS, allKeysSearch, binarySearch, byAllKeys, run, searchAll, sequentialSearch } from './logic.ts'

// Captured from `cobc -x search.cbl && printf '3\n2\n102\n499\n1\n' | ./search` (GnuCOBOL 3.1.2),
// with each typed value appended to its prompt as a terminal would echo it.
it('prints what GnuCOBOL prints for the README inputs', () => {
  expect(run(DEFAULT_INPUTS)).toEqual([
    ' ',
    '==================================================',
    'Searching keyed table using binary search.',
    'Enter id-1 to search for: 3',
    ' Record found:',
    '----------------',
    'Item id-1: 0003',
    'Item id-2: 0103',
    'Item id-3: 0498',
    'Item Name: test item 3     ',
    'Item Date: 2021/03/03',
    ' ',
    ' ',
    '==================================================',
    'Searching again with all required ids matching.',
    'Enter id-1 to search for: 2',
    'Enter id-2 to search for: 102',
    'Enter id-3 to search for: 499',
    ' Record found:',
    '----------------',
    'Item id-1: 0002',
    'Item id-2: 0102',
    'Item id-3: 0499',
    'Item Name: test item 2     ',
    'Item Date: 2021/02/02',
    ' ',
    ' ',
    '==================================================',
    'Searching not keyed table using sequential search.',
    'Enter id: 1',
    ' Record found:',
    '---------------',
    '   ws-no-key-id: 0001',
    'ws-no-key-value: Value of id 1.           ',
    ' ',
    ' ',
  ])
})

it('reports not found for ids missing from each table', () => {
  const lines = run({ binaryId1: '7', allId1: '2', allId2: '102', allId3: '500', sequentialId: '9' })
  expect(lines.filter((line) => line === 'Item not found.')).toHaveLength(3)
})

it('binary search probes the middle row first; sequential search walks from row 1', () => {
  expect(binarySearch('2').probes).toEqual([1])
  expect(binarySearch('3').probes).toEqual([1, 2])
  expect(binarySearch('0').probes).toEqual([1, 0])
  expect(sequentialSearch('1').probes).toEqual([0, 1, 2])
  expect(allKeysSearch('1', '101', '500').index).toBe(0)
})

it('ACCEPTs ids into PIC 9(4)', () => {
  expect(binarySearch('0003').index).toBe(2)
  expect(binarySearch('abc').index).toBeNull()
  expect(sequentialSearch('00021').index).toBe(0)
})

it('SEARCH ALL orders ws-item-id-3 descending when the other keys tie', () => {
  const table = [500, 499, 498].map((id3) => ({ id1: 1, id2: 101, id3, name: '', date: '' }))
  expect(searchAll(table, byAllKeys(1, 101, 498)).index).toBe(2)
  expect(searchAll(table, byAllKeys(1, 101, 500)).index).toBe(0)
})
