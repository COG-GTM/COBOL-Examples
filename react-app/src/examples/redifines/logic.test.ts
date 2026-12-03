import { DEFAULT_CUSTOMERS, compBytes, hex, nameStorage, run, runCustomers, runDataTypes } from './logic.ts'

// Captured from `cobc -x redefines.cbl && ./redefines` (GnuCOBOL 3.1.2, x86-64, UTF-8 terminal).
const GNUCOBOL_OUTPUT = [
  ' ',
  '1. Person record with first/last name entered.',
  '2. Corp record with corp name entered.',
  '3. Person record with corp name entered.',
  ' ',
  'Displaying fake customer data:',
  '------------------------------',
  ' ',
  'Customer Type: PERSON',
  'First Name: test-first',
  'Last Name: test-last           ',
  'Address: ',
  '123 fake st         ',
  'NV, 12345',
  '------------------------------',
  ' ',
  'Customer Type: CORP',
  'Company name: no-name corp                  ',
  'Address: ',
  '567 real st         ',
  'NY, 11795',
  '------------------------------',
  ' ',
  'Customer Type: PERSON',
  'First Name: SET CORP V',
  'Last Name: ALUE                ',
  'Address: ',
  '890 what st         ',
  'MA, 09345',
  '------------------------------',
  ' ',
  ' ',
  'Redefines with different variable types:',
  '----------------------------------------',
  'Value entered in ws-data-disp-value: ABC123',
  'ws-data-disp-value x(10): ABC123    ',
  'ws-data-comp-value comp-2: 6.041250258948924E-154',
  ' ',
  '----------------------------------------',
  'Value entered in ws-data-comp-value: 12345.63',
  // Bytes 3D 0A D7 A3 D0 1C C8 40 20 20: '=', a newline, then UTF-8 decoding of the rest.
  'ws-data-disp-value x(10): =\n\u05e3\ufffd\u001c\ufffd@  ',
  'ws-data-comp-value comp-2: 12345.63',
  ' ',
]

it('prints what GnuCOBOL prints for the program as written', () => {
  expect(run(DEFAULT_CUSTOMERS, 'ABC123', '12345.63')).toEqual(GNUCOBOL_OUTPUT)
})

it('splits a corp name moved into a person record across first and last name', () => {
  const customer = { ...DEFAULT_CUSTOMERS[2], corpName: 'ACME WIDGETS INTERNATIONAL' }
  expect(nameStorage(customer)).toBe('ACME WIDGETS INTERNATIONAL    ')
  expect(runCustomers([customer])).toContain('First Name: ACME WIDGE')
  expect(runCustomers([customer])).toContain('Last Name: TS INTERNATIONAL    ')
})

it('shows first and last name as one 30-character corp name', () => {
  const customer = { ...DEFAULT_CUSTOMERS[0], type: 'corp' as const }
  expect(runCustomers([customer])).toContain('Company name: test-firsttest-last           ')
})

it('zero-fills the zip and truncates street and state', () => {
  const customer = { ...DEFAULT_CUSTOMERS[0], street: '1234 Very Long Street Name', state: 'CAX', zip: '42' }
  const lines = runCustomers([customer])
  expect(lines).toContain('1234 Very Long Stree')
  expect(lines).toContain('CA, 00042')
})

it('reads the text bytes as a double and the double bytes as text', () => {
  expect(runDataTypes('AAAAAAAA', '1')).toEqual(
    expect.arrayContaining([
      'ws-data-comp-value comp-2: 2261634.509803921',
      'ws-data-comp-value comp-2: 1',
    ]),
  )
  expect(hex(compBytes(12345.63))).toBe('3D 0A D7 A3 D0 1C C8 40 20 20')
})

it('moves nothing into the COMP-2 field when no number was entered', () => {
  const lines = runDataTypes('ABC123', null)
  expect(lines.some((line) => line.startsWith('Value entered in ws-data-comp-value'))).toBe(false)
  expect(lines).toContain('Value entered in ws-data-disp-value: ABC123')
})
