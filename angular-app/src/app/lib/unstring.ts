import { picX } from './pic';

export interface UnstringDelimiter {
  value: string;
  /** DELIMITED BY ALL: consecutive occurrences are treated as one delimiter. */
  all?: boolean;
}

export interface UnstringTarget {
  length: number;
  /** Numeric (PIC 9) receiving fields are right-justified and zero-filled. */
  numeric?: boolean;
}

export interface UnstringOptions {
  delimiters: UnstringDelimiter[];
  into: UnstringTarget[];
  /** WITH POINTER (1-based). Defaults to 1. */
  pointer?: number;
  /** TALLYING IN starting value. Defaults to 0. */
  tallying?: number;
}

export interface UnstringField {
  value: string;
  /** DELIMITER IN: the delimiter that ended this field (empty when end of source reached). */
  delimiter: string;
  /** COUNT IN: number of source characters examined for this field. */
  count: number;
}

export interface UnstringResult {
  fields: UnstringField[];
  pointer: number;
  tallying: number;
  overflow: boolean;
}

function fit(value: string, target: UnstringTarget): string {
  if (!target.numeric) return picX(value, target.length);
  const digits = value.replace(/\D/g, '');
  return digits.slice(-target.length).padStart(target.length, '0');
}

/** TypeScript implementation of the COBOL UNSTRING statement. */
export function unstring(source: string, options: UnstringOptions): UnstringResult {
  const start = options.pointer ?? 1;
  let tallying = options.tallying ?? 0;
  const fields: UnstringField[] = [];

  if (start < 1 || start > source.length) {
    return { fields, pointer: start, tallying, overflow: true };
  }

  let pos = start - 1;
  for (const target of options.into) {
    if (pos >= source.length) break;

    const delimiters = options.delimiters.filter((d) => d.value);
    let matchAt = delimiters.length ? source.length : Math.min(pos + target.length, source.length);
    let matched: UnstringDelimiter | undefined;
    for (let i = pos; i < source.length && delimiters.length && !matched; i++) {
      matched = delimiters.find((d) => source.startsWith(d.value, i));
      if (matched) matchAt = i;
    }

    const data = source.slice(pos, matchAt);
    pos = matchAt;
    if (matched) {
      pos += matched.value.length;
      while (matched.all && source.startsWith(matched.value, pos)) pos += matched.value.length;
    }

    fields.push({ value: fit(data, target), delimiter: matched?.value ?? '', count: data.length });
    tallying++;
  }

  return { fields, pointer: pos + 1, tallying, overflow: pos < source.length };
}
