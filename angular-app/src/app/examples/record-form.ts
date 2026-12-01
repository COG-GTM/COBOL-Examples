import { CobolRecord } from '../lib/generate';

/** Editable values of ws-record from json_generate.cbl / xml_generate.cbl. */
export interface WsRecordValues {
  name: string;
  value: string;
  blank: string;
  enabled: boolean;
}

export const DEFAULT_WS_RECORD: WsRecordValues = {
  name: 'Test Name',
  value: 'Test Value',
  blank: '',
  enabled: true,
};

/** Builds ws-record with its PIC X(10) / X(5) fields and NAME OF overrides. */
export function toWsRecord(values: WsRecordValues, flagAsAttribute = false): CobolRecord {
  const field = (v: string, len: number) => v.slice(0, len).padEnd(len, ' ');
  return {
    name: 'ws-record',
    fields: [
      { cobolName: 'ws-record-name', nameOverride: 'name', value: field(values.name, 10) },
      { cobolName: 'ws-record-value', nameOverride: 'value', value: field(values.value, 10) },
      { cobolName: 'ws-record-blank', value: field(values.blank, 10) },
      {
        cobolName: 'ws-record-flag',
        nameOverride: 'enabled',
        value: field(values.enabled ? 'true' : 'false', 5),
        attribute: flagAsAttribute,
      },
    ],
  };
}
