import { DEFAULT_RECORD, generateXml, run } from './logic.ts'

// Pinned against GnuCOBOL 3.1.2 + libxml2 2.9.12 (`cobc -x xml_generate.cbl`, and a copy that ACCEPTs the fields).
it('prints what GnuCOBOL prints for the program as written', () => {
  expect(run(DEFAULT_RECORD)).toEqual([
    'XML document successfully generated.',
    'Generated xml for record: Test Name Test Value          true ',
    '----------------------------',
    '<?xml version="1.0"?>\n<ws-record enabled="true"><name>Test Name</name><value>Test Value</value></ws-record>',
    '----------------------------',
    'XML output character count: 0107',
    'Done.',
  ])
})

it('writes an empty element when every child is suppressed', () => {
  const lines = run({ name: '', value: '', blank: '', enabled: false })
  expect(lines[1]).toBe('Generated xml for record:                               false')
  expect(lines[3]).toBe('<?xml version="1.0"?>\n<ws-record enabled="false"/>')
  expect(lines[5]).toBe('XML output character count: 0050')
})

it('escapes markup characters and keeps leading spaces', () => {
  const xml = generateXml({ name: '  a<b&c "d', value: "'x'>", blank: 'hi there', enabled: true })
  expect(xml).toBe(
    '<?xml version="1.0"?>\n<ws-record enabled="true"><name>  a&lt;b&amp;c &quot;d</name><value>\'x\'&gt;</value><ws-record-blank>hi there</ws-record-blank></ws-record>',
  )
  expect(xml.length).toBe(160)
})

it('raises XML-CODE 400 when the document does not fit in PIC X(256)', () => {
  expect(run({ name: '&&&&&&&&&&', value: '&&&&&&&&&&', blank: '&&&&&&&&&&', enabled: true })).toEqual([
    'Error generating xml error +000000400',
  ])
})

it('suppresses only space-filled fields, not other whitespace', () => {
  expect(generateXml({ ...DEFAULT_RECORD, name: '\u00a0', value: '', blank: '' })).toContain('<name>\u00a0</name>')
})

it('writes an XML-forbidden control character as hex with its field padding', () => {
  const xml = generateXml({ ...DEFAULT_RECORD, name: 'a\u000bb ', value: 'a\tb' })
  expect(xml).toContain('<hex.name>610b6220202020202020</hex.name>')
  expect(xml).toContain('<value>a\tb</value>')
  expect(new DOMParser().parseFromString(xml, 'application/xml').querySelector('parsererror')).toBeNull()
})
