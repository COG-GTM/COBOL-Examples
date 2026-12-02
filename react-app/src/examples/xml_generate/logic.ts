import { picX, pic9 } from '../../cobol/fields.ts'
import { trim } from '../../cobol/intrinsics.ts'
import { DEFAULT_RECORD, recordStorage, type JsonRecord } from '../json_generate/logic.ts'

export type XmlRecord = JsonRecord
export { DEFAULT_RECORD, recordStorage }

const OUTPUT_SIZE = 256
const DECLARATION = '<?xml version="1.0"?>\n'

function trimmedContent(field: string): string {
  return field.replace(/(?<=.) +$/, '')
}

/** libxml2 escaping of element text (xmlEncodeSpecialChars). */
function escapeText(text: string): string {
  return text.replace(/[&<>"\r]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\r': '&#13;' })[c]!)
}

/** libxml2 escaping of attribute values. */
function escapeAttribute(text: string): string {
  return text.replace(/[&<>"\n\r\t]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\n': '&#10;', '\r': '&#13;', '\t': '&#9;' })[c]!,
  )
}

/**
 * XML GENERATE ... WITH XML-DECLARATION, the flag as an attribute named "enabled", SUPPRESS WHEN SPACES.
 * SUPPRESS only drops elements: GnuCOBOL still writes a blank attribute (as enabled=" ").
 */
export function generateXml(record: XmlRecord): string {
  const flag = picX(record.enabled ? 'true' : 'false', 5)
  const elements: [string, string][] = [
    ['name', picX(record.name, 10)],
    ['value', picX(record.value, 10)],
    ['ws-record-blank', picX(record.blank, 10)],
  ]
  const children = elements
    .filter(([, field]) => field.trim() !== '')
    .map(([tag, field]) => `<${tag}>${escapeText(trimmedContent(field))}</${tag}>`)
    .join('')
  const open = `<ws-record enabled="${escapeAttribute(trimmedContent(flag))}"`
  return DECLARATION + (children === '' ? `${open}/>` : `${open}>${children}</ws-record>`)
}

export function run(record: XmlRecord): string[] {
  const xml = generateXml(record)
  if (xml.length > OUTPUT_SIZE) return ['Error generating xml error +000000400']
  return [
    'XML document successfully generated.',
    `Generated xml for record: ${recordStorage(record)}`,
    '----------------------------',
    trim(picX(xml, OUTPUT_SIZE)),
    '----------------------------',
    `XML output character count: ${pic9(xml.length, 4)}`,
    'Done.',
  ]
}
