/** A COBOL group item field with an optional NAME OF override and TYPE OF ATTRIBUTE flag. */
export interface RecordField {
  cobolName: string;
  value: string;
  nameOverride?: string;
  attribute?: boolean;
}

export interface CobolRecord {
  name: string;
  fields: RecordField[];
}

/** Size in bytes of the UTF-8 encoded output, as reported by COUNT IN. */
export const byteLength = (value: string) => new TextEncoder().encode(value).length;

const fieldName = (field: RecordField) => field.nameOverride ?? field.cobolName;

/** JSON GENERATE: trailing spaces are removed; an all-space value keeps one space. */
export function jsonGenerate(record: CobolRecord): string {
  const body: Record<string, string> = {};
  for (const field of record.fields)
    body[fieldName(field)] = field.value.replace(/ +$/, '') || field.value.slice(0, 1);
  return JSON.stringify({ [record.name]: body });
}

export interface XmlGenerateOptions {
  xmlDeclaration?: boolean;
  /** SUPPRESS WHEN SPACES: omit fields whose value is all spaces. */
  suppressWhenSpaces?: boolean;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** XML GENERATE with optional declaration, attribute fields and SUPPRESS WHEN SPACES. */
export function xmlGenerate(record: CobolRecord, options: XmlGenerateOptions = {}): string {
  const included = record.fields.filter(
    (f) => !(options.suppressWhenSpaces && /^ *$/.test(f.value)),
  );
  const attributes = included
    .filter((f) => f.attribute)
    .map((f) => ` ${fieldName(f)}="${escapeXml(f.value.replace(/ +$/, ''))}"`)
    .join('');
  const elements = included
    .filter((f) => !f.attribute)
    .map((f) => {
      const name = fieldName(f);
      return `<${name}>${escapeXml(f.value.replace(/ +$/, ''))}</${name}>`;
    })
    .join('');
  const declaration = options.xmlDeclaration ? '<?xml version="1.0" encoding="UTF-8"?>' : '';
  return `${declaration}<${record.name}${attributes}>${elements}</${record.name}>`;
}
