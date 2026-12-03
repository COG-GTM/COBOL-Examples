import { picX, pic9 } from '../../cobol/fields.ts'
import { comp2FromBytes, comp2ToBytes } from '../../cobol/comp2.ts'
import { displayComp2 } from '../../cobol/intrinsics.ts'

export type CustomerType = 'person' | 'corp'
/** Which of the two views over ws-customer-name the program MOVEs the name into. */
export type NameEntry = 'first-last' | 'corp'

export interface Customer {
  type: CustomerType
  nameEntry: NameEntry
  firstName: string
  lastName: string
  corpName: string
  street: string
  state: string
  zip: string
}

export const DEFAULT_CUSTOMERS: Customer[] = [
  {
    type: 'person',
    nameEntry: 'first-last',
    firstName: 'test-first',
    lastName: 'test-last',
    corpName: '',
    street: '123 fake st',
    state: 'NV',
    zip: '12345',
  },
  {
    type: 'corp',
    nameEntry: 'corp',
    firstName: '',
    lastName: '',
    corpName: 'no-name corp',
    street: '567 real st',
    state: 'NY',
    zip: '11795',
  },
  {
    type: 'person',
    nameEntry: 'corp',
    firstName: '',
    lastName: '',
    corpName: 'SET CORP VALUE',
    street: '890 what st',
    state: 'MA',
    zip: '09345',
  },
]

/** The 30 bytes of ws-customer-name, shared by first-name x(10) + last-name x(20) and corp-name x(30). */
export function nameStorage(customer: Customer): string {
  return customer.nameEntry === 'corp'
    ? picX(customer.corpName, 30)
    : picX(customer.firstName, 10) + picX(customer.lastName, 20)
}

function zipValue(zip: string): number {
  const digits = zip.replace(/\D/g, '')
  return digits === '' ? 0 : Number(digits)
}

export function runCustomers(customers: Customer[]): string[] {
  const lines = [' ']
  customers.forEach((customer, i) => {
    const type = customer.type === 'person' ? 'Person' : 'Corp'
    const entry = customer.nameEntry === 'corp' ? 'corp name' : 'first/last name'
    lines.push(`${i + 1}. ${type} record with ${entry} entered.`)
  })
  lines.push(' ', 'Displaying fake customer data:', '------------------------------', ' ')
  for (const customer of customers) {
    const name = nameStorage(customer)
    if (customer.type === 'person') {
      lines.push('Customer Type: PERSON', `First Name: ${name.slice(0, 10)}`, `Last Name: ${name.slice(10)}`)
    } else {
      lines.push('Customer Type: CORP', `Company name: ${name}`)
    }
    lines.push(
      'Address: ',
      picX(customer.street, 20),
      `${picX(customer.state, 2)}, ${pic9(zipValue(customer.zip), 5)}`,
      '------------------------------',
      ' ',
    )
  }
  return lines
}

/** ws-data-disp-value x(10) after MOVE text: the text's bytes, space-padded or truncated to 10. */
export function dispBytes(text: string): Uint8Array {
  const bytes = new Uint8Array(10).fill(0x20)
  bytes.set(new TextEncoder().encode(text).slice(0, 10))
  return bytes
}

/** ws-data-disp-value x(10) after MOVE number to the COMP-2 redefinition: 8 double bytes, then the 2 untouched spaces. */
export function compBytes(value: number): Uint8Array {
  const bytes = new Uint8Array(10).fill(0x20)
  bytes.set(comp2ToBytes(value))
  return bytes
}

/** DISPLAY of raw bytes as a UTF-8 terminal shows them (invalid sequences become U+FFFD). */
function displayBytes(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes)
}

/** compText is null when no number was entered, so nothing is moved into the COMP-2 field. */
export function runDataTypes(dispText: string, compText: string | null): string[] {
  const disp = dispBytes(dispText)
  const lines = [
    ' ',
    'Redefines with different variable types:',
    '----------------------------------------',
    `Value entered in ws-data-disp-value: ${dispText}`,
    `ws-data-disp-value x(10): ${displayBytes(disp)}`,
    `ws-data-comp-value comp-2: ${displayComp2(comp2FromBytes(disp))}`,
    ' ',
  ]
  if (compText === null) return lines
  const comp = compBytes(Number(compText))
  return [
    ...lines,
    '----------------------------------------',
    `Value entered in ws-data-comp-value: ${compText}`,
    `ws-data-disp-value x(10): ${displayBytes(comp)}`,
    `ws-data-comp-value comp-2: ${displayComp2(comp2FromBytes(comp))}`,
    ' ',
  ]
}

export function run(customers: Customer[], dispText: string, compText: string | null): string[] {
  return [...runCustomers(customers), ...runDataTypes(dispText, compText)]
}

export function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ')
}
