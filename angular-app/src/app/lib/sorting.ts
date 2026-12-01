export type Comparator<T> = (a: T, b: T) => number;

/** Classic two-way merge of two sequences, as performed by COBOL MERGE on its input files. */
export function mergeTwo<T>(left: readonly T[], right: readonly T[], compare: Comparator<T>): T[] {
  const result: T[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    result.push(compare(left[i], right[j]) <= 0 ? left[i++] : right[j++]);
  }
  return result.concat(left.slice(i), right.slice(j));
}

/** Stable top-down merge sort, used for the COBOL SORT step. */
export function mergeSort<T>(items: readonly T[], compare: Comparator<T>): T[] {
  if (items.length <= 1) return [...items];
  const middle = Math.floor(items.length / 2);
  return mergeTwo(
    mergeSort(items.slice(0, middle), compare),
    mergeSort(items.slice(middle), compare),
    compare,
  );
}

export function ascending<T>(key: (item: T) => number | string): Comparator<T> {
  return (a, b) => {
    const ka = key(a);
    const kb = key(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  };
}

export function descending<T>(key: (item: T) => number | string): Comparator<T> {
  const asc = ascending(key);
  return (a, b) => asc(b, a);
}

export interface SearchResult {
  index: number;
  comparisons: number;
}

/** SEARCH ALL: binary search over a table ordered by its keys. */
export function binarySearch<T>(
  table: readonly T[],
  compareToTarget: (item: T) => number,
): SearchResult {
  let low = 0;
  let high = table.length - 1;
  let comparisons = 0;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const cmp = compareToTarget(table[mid]);
    comparisons++;
    if (cmp === 0) return { index: mid, comparisons };
    if (cmp < 0) low = mid + 1;
    else high = mid - 1;
  }
  return { index: -1, comparisons };
}

/** SEARCH: sequential search that needs no ordering or key. */
export function sequentialSearch<T>(
  table: readonly T[],
  predicate: (item: T) => boolean,
): SearchResult {
  for (let i = 0; i < table.length; i++) {
    if (predicate(table[i])) return { index: i, comparisons: i + 1 };
  }
  return { index: -1, comparisons: table.length };
}
