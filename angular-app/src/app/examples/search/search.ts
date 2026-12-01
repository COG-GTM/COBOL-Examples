import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { binarySearch, sequentialSearch, SearchResult } from '../../lib/sorting';
import { picNine } from '../../lib/pic';

export interface KeyedItem {
  id1: number;
  id2: number;
  id3: number;
  name: string;
  date: string;
}

export interface UnkeyedItem {
  id: number;
  value: string;
}

/** ws-item-table: ASCENDING KEY id-1, id-2, DESCENDING KEY id-3. */
export const KEYED_ITEMS: readonly KeyedItem[] = [
  { id1: 1, id2: 101, id3: 500, name: 'test item 1', date: '2021/01/01' },
  { id1: 2, id2: 102, id3: 499, name: 'test item 2', date: '2021/02/02' },
  { id1: 3, id2: 103, id3: 498, name: 'test item 3', date: '2021/03/03' },
];

/** ws-no-key-item-table: no key, not sorted. */
export const UNKEYED_ITEMS: readonly UnkeyedItem[] = [
  { id: 2, value: 'Value of id 2.' },
  { id: 3, value: 'Value of id 3.' },
  { id: 1, value: 'Value of id 1.' },
];

const cmp = (a: number, b: number) => a - b;

/** SEARCH ALL ... WHEN id-1 = target. */
export function searchById1(id1: number): SearchResult {
  return binarySearch(KEYED_ITEMS, (item) => cmp(item.id1, id1));
}

/** SEARCH ALL ... WHEN id-1, id-2 and id-3 all match, honouring the key directions. */
export function searchByAllKeys(id1: number, id2: number, id3: number): SearchResult {
  return binarySearch(
    KEYED_ITEMS,
    (item) => cmp(item.id1, id1) || cmp(item.id2, id2) || cmp(id3, item.id3),
  );
}

/** SEARCH ... WHEN no-key-id = target. */
export function searchUnkeyed(id: number): SearchResult {
  return sequentialSearch(UNKEYED_ITEMS, (item) => item.id === id);
}

const idValidators = [Validators.required, Validators.min(0), Validators.max(9999)];

@Component({
  selector: 'app-search',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="search">
      <div class="grid-2">
        <div class="card">
          <h2>Keyed table (sorted)</h2>
          <table class="data">
            <thead>
              <tr>
                <th>id-1 ↑</th>
                <th>id-2 ↑</th>
                <th>id-3 ↓</th>
                <th>Name</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              @for (item of keyed; track item.id1) {
                <tr>
                  <td>{{ pad(item.id1) }}</td>
                  <td>{{ pad(item.id2) }}</td>
                  <td>{{ pad(item.id3) }}</td>
                  <td>{{ item.name }}</td>
                  <td>{{ item.date }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="card">
          <h2>Unkeyed table</h2>
          <table class="data">
            <thead>
              <tr>
                <th>no-key-id</th>
                <th>no-key-value</th>
              </tr>
            </thead>
            <tbody>
              @for (item of unkeyed; track item.id) {
                <tr>
                  <td>{{ pad(item.id) }}</td>
                  <td>{{ item.value }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <form class="card" [formGroup]="binaryForm" (ngSubmit)="runBinary()">
        <h2>SEARCH ALL (binary) on id-1</h2>
        <div class="form-row">
          <label>id-1 <input type="number" formControlName="id1" /></label>
          <button type="submit" [disabled]="binaryForm.invalid">Search</button>
        </div>
        @if (binaryResult(); as r) {
          <p class="mono">{{ describe(r, true) }}</p>
        }
      </form>

      <form class="card" [formGroup]="allKeysForm" (ngSubmit)="runAllKeys()">
        <h2>SEARCH ALL with all keys matching</h2>
        <div class="form-row">
          <label>id-1 <input type="number" formControlName="id1" /></label>
          <label>id-2 <input type="number" formControlName="id2" /></label>
          <label>id-3 <input type="number" formControlName="id3" /></label>
          <button type="submit" [disabled]="allKeysForm.invalid">Search</button>
        </div>
        @if (allKeysResult(); as r) {
          <p class="mono">{{ describe(r, true) }}</p>
        }
      </form>

      <form class="card" [formGroup]="sequentialForm" (ngSubmit)="runSequential()">
        <h2>SEARCH (sequential) on unkeyed table</h2>
        <div class="form-row">
          <label>id <input type="number" formControlName="id" /></label>
          <button type="submit" [disabled]="sequentialForm.invalid">Search</button>
        </div>
        @if (sequentialResult(); as r) {
          <p class="mono">{{ describe(r, false) }}</p>
        }
      </form>
    </app-example-page>
  `,
})
export class Search {
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly keyed = KEYED_ITEMS;
  protected readonly unkeyed = UNKEYED_ITEMS;
  protected readonly pad = (n: number) => picNine(n, 4);

  protected readonly binaryForm = this.fb.group({ id1: [2, idValidators] });
  protected readonly allKeysForm = this.fb.group({
    id1: [3, idValidators],
    id2: [103, idValidators],
    id3: [498, idValidators],
  });
  protected readonly sequentialForm = this.fb.group({ id: [1, idValidators] });

  protected readonly binaryResult = signal<SearchResult | null>(null);
  protected readonly allKeysResult = signal<SearchResult | null>(null);
  protected readonly sequentialResult = signal<SearchResult | null>(null);

  runBinary(): void {
    this.binaryResult.set(searchById1(this.binaryForm.getRawValue().id1));
  }

  runAllKeys(): void {
    const { id1, id2, id3 } = this.allKeysForm.getRawValue();
    this.allKeysResult.set(searchByAllKeys(id1, id2, id3));
  }

  runSequential(): void {
    this.sequentialResult.set(searchUnkeyed(this.sequentialForm.getRawValue().id));
  }

  describe(result: SearchResult, keyed: boolean): string {
    const steps = `${result.comparisons} comparison${result.comparisons === 1 ? '' : 's'}`;
    if (result.index < 0) return `Item not found. (${steps})`;
    if (keyed) {
      const item = KEYED_ITEMS[result.index];
      return `Record found: id-1 ${this.pad(item.id1)}, id-2 ${this.pad(item.id2)}, id-3 ${this.pad(item.id3)}, "${item.name}", ${item.date} (${steps})`;
    }
    const item = UNKEYED_ITEMS[result.index];
    return `Record found: ws-no-key-id ${this.pad(item.id)}, ws-no-key-value "${item.value}" (${steps})`;
  }
}
