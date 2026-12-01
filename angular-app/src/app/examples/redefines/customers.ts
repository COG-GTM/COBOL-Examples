import { SharedStorage } from '../../lib/storage';

export interface Address {
  street: string;
  state: string;
  zip: string;
}

/** ws-customer-type 88-levels as a discriminated union over the shared name area. */
export type Customer =
  | { type: 'person'; firstName: string; lastName: string; address: Address }
  | { type: 'corp'; corpName: string; address: Address };

/**
 * One ws-customer entry. The 30-byte name area is shared by
 * ws-customer-name (first X(10) + last X(20)) and ws-corp-name X(30).
 */
export class CustomerRecord {
  readonly nameArea = new SharedStorage(30);

  constructor(
    public type: 'person' | 'corp',
    public address: Address,
  ) {}

  setPersonName(first: string, last: string): this {
    this.nameArea.writeText(0, 10, first);
    this.nameArea.writeText(10, 20, last);
    return this;
  }

  setCorpName(name: string): this {
    this.nameArea.writeText(0, 30, name);
    return this;
  }

  get firstName(): string {
    return this.nameArea.readText(0, 10);
  }

  get lastName(): string {
    return this.nameArea.readText(10, 20);
  }

  get corpName(): string {
    return this.nameArea.readText(0, 30);
  }

  /** Reads the record through the view selected by its type, like the COBOL IF. */
  toCustomer(): Customer {
    return this.type === 'person'
      ? {
          type: 'person',
          firstName: this.firstName,
          lastName: this.lastName,
          address: this.address,
        }
      : { type: 'corp', corpName: this.corpName, address: this.address };
  }
}

/** The three records from redefines.cbl. */
export function sampleCustomers(): CustomerRecord[] {
  return [
    new CustomerRecord('person', {
      street: '123 fake st',
      state: 'NV',
      zip: '12345',
    }).setPersonName('test-first', 'test-last'),
    new CustomerRecord('corp', { street: '567 real st', state: 'NY', zip: '11795' }).setCorpName(
      'no-name corp',
    ),
    new CustomerRecord('person', { street: '890 what st', state: 'MA', zip: '09345' }).setCorpName(
      'SET CORP VALUE',
    ),
  ];
}

/** ws-data-disp-value X(10) redefined as ws-data-comp-value COMP-2. */
export function dataTypeViews(write: { text: string } | { float: number }) {
  const storage = new SharedStorage(10);
  if ('text' in write) storage.writeText(0, 10, write.text);
  else storage.writeFloat64(0, write.float);
  return {
    asText: storage.readText(0, 10),
    asFloat: storage.readFloat64(0),
    hex: storage.hex(),
  };
}
