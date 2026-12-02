// The UNSTRING statement: DELIMITED BY [ALL] ... INTO ... WITH POINTER ... TALLYING.

export interface UnstringDelimiter {
  value: string
  /** DELIMITED BY ALL: consecutive repeats count as one delimiter. */
  all?: boolean
}

export interface UnstringField {
  /** Data moved to the receiver, before it is padded or truncated to the receiver's PIC. */
  value: string
  /** DELIMITER IN: the delimiter that ended the field, or null when the source ran out. */
  delimiter: string | null
  /** COUNT IN: characters examined for this field. */
  count: number
}

export interface UnstringResult {
  /** One entry per receiver that was filled; receivers past the end keep their old value. */
  fields: UnstringField[]
  /** WITH POINTER after the statement (1-based). */
  pointer: number
  /** ON OVERFLOW: the pointer was out of range, or source data was left after the last receiver. */
  overflow: boolean
}

export function unstring(
  source: string,
  delimiters: UnstringDelimiter[],
  receivers: number,
  pointer = 1,
): UnstringResult {
  const length = source.length
  if (pointer < 1 || pointer > length) return { fields: [], pointer, overflow: true }

  const fields: UnstringField[] = []
  let position = pointer - 1
  while (fields.length < receivers && position < length) {
    let end = position
    let match: UnstringDelimiter | undefined
    for (; end < length && !match; end++) {
      match = delimiters.find((d) => source.startsWith(d.value, end))
    }
    if (match) end--
    const value = source.slice(position, end)
    let next = end
    if (match) {
      next += match.value.length
      while (match.all && source.startsWith(match.value, next)) next += match.value.length
    }
    fields.push({ value, delimiter: match?.value ?? null, count: value.length })
    position = next
  }
  return { fields, pointer: position + 1, overflow: position < length }
}
