import { picX, pic9 } from '../../cobol/fields.ts'
import { trim } from '../../cobol/intrinsics.ts'

export interface JsonRecord {
  name: string
  value: string
  blank: string
  /** SET ws-record-flag-enabled (88 "true") or ws-record-flag-disabled (88 "false"). */
  enabled: boolean
}

export const DEFAULT_RECORD: JsonRecord = { name: 'Test Name', value: 'Test Value', blank: '', enabled: true }

const OUTPUT_SIZE = 256

/** The 35 bytes of ws-record: name x(10), value x(10), blank x(10), flag x(5). */
export function recordStorage(record: JsonRecord): string {
  return (
    picX(record.name, 10) +
    picX(record.value, 10) +
    picX(record.blank, 10) +
    picX(record.enabled ? 'true' : 'false', 5)
  )
}

/** GnuCOBOL trims trailing spaces from alphanumeric content; an all-space field keeps one space. */
export function trimmedContent(field: string): string {
  return field.replace(/(?<=.) +$/s, '')
}

const JSON_ESCAPES: Record<string, string> = {
  '"': '\\"',
  '\\': '\\\\',
  '/': '\\/',
  '\b': '\\b',
  '\f': '\\f',
  '\n': '\\n',
  '\r': '\\r',
  '\t': '\\t',
}

/** json-c's string escaping (JSON_C_TO_STRING_PLAIN, so '/' is escaped too). */
function jsonString(text: string): string {
  const escaped = Array.from(text, (c) => {
    if (c in JSON_ESCAPES) return JSON_ESCAPES[c]
    const code = c.charCodeAt(0)
    return code < 0x20 ? `\\u${code.toString(16).padStart(4, '0')}` : c
  }).join('')
  return `"${escaped}"`
}

/** JSON GENERATE ... NAME OF ws-record-name IS "name", ws-record-value IS "value", ws-record-flag IS "enabled". */
export function generateJson(record: JsonRecord): string {
  const fields: [string, string][] = [
    ['name', picX(record.name, 10)],
    ['value', picX(record.value, 10)],
    ['ws-record-blank', picX(record.blank, 10)],
    ['enabled', picX(record.enabled ? 'true' : 'false', 5)],
  ]
  const members = fields.map(([key, field]) => `${jsonString(key)}:${jsonString(trimmedContent(field))}`)
  return `{"ws-record":{${members.join(',')}}}`
}

export function run(record: JsonRecord): string[] {
  const json = generateJson(record)
  if (json.length > OUTPUT_SIZE) return ['Error generating JSON error +000000001']
  return [
    'JSON document successfully generated.',
    `Generated JSON for record: ${recordStorage(record)}`,
    '----------------------------',
    trim(picX(json, OUTPUT_SIZE)),
    '----------------------------',
    `JSON output character count: ${pic9(json.length, 4)}`,
    'Done.',
  ]
}
