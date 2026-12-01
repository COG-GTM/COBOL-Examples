import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { ExamplePage } from '../../shared/example-page';
import { ascending, descending, mergeSort, mergeTwo } from '../../lib/sorting';
import { CustomerRecord, EAST_CUSTOMERS, toFixedRecord, WEST_CUSTOMERS } from './customers';

const byCustomerId = ascending<CustomerRecord>((c) => c.customerId);
const byContractIdDesc = descending<CustomerRecord>((c) => c.contractId);

/** MERGE fd-sorting-file ON ASCENDING KEY f-customer-id USING east, west. */
export function mergeCustomerFiles(
  east: readonly CustomerRecord[],
  west: readonly CustomerRecord[],
  sortInputsFirst: boolean,
): CustomerRecord[] {
  const left = sortInputsFirst ? mergeSort(east, byCustomerId) : east;
  const right = sortInputsFirst ? mergeSort(west, byCustomerId) : west;
  return mergeTwo(left, right, byCustomerId);
}

/** SORT fd-sorting-file ON DESCENDING KEY f-customer-contract-id. */
export function sortByContractIdDesc(records: readonly CustomerRecord[]): CustomerRecord[] {
  return mergeSort(records, byContractIdDesc);
}

@Component({
  selector: 'app-merge-sort',
  imports: [ExamplePage, ReactiveFormsModule, NgTemplateOutlet],
  template: `
    <app-example-page path="merge-sort">
      <ng-template #customerTable let-rows let-id="id">
        <table class="data" [attr.data-testid]="id">
          <thead>
            <tr>
              <th>customer-id</th>
              <th>last-name</th>
              <th>first-name</th>
              <th>contract-id</th>
              <th>comment</th>
            </tr>
          </thead>
          <tbody>
            @for (c of rows; track $index) {
              <tr>
                <td>{{ c.customerId }}</td>
                <td>{{ c.lastName }}</td>
                <td>{{ c.firstName }}</td>
                <td>{{ c.contractId }}</td>
                <td>{{ c.comment }}</td>
              </tr>
            }
          </tbody>
        </table>
      </ng-template>

      <h2>1. Create test data</h2>
      <div class="grid-2">
        <div class="card">
          <h3>test-file-1.txt (east)</h3>
          <ng-container
            *ngTemplateOutlet="customerTable; context: { $implicit: east, id: 'east' }"
          />
        </div>
        <div class="card">
          <h3>test-file-2.txt (west)</h3>
          <ng-container
            *ngTemplateOutlet="customerTable; context: { $implicit: west, id: 'west' }"
          />
        </div>
      </div>

      <div class="card">
        <h2>2. Merge on ascending customer-id</h2>
        <form [formGroup]="form">
          <label class="inline">
            <input type="checkbox" formControlName="sortInputs" />
            Sort each input file first (COBOL MERGE expects inputs already ordered on the key; the
            original test files are not)
          </label>
        </form>
        <ng-container
          *ngTemplateOutlet="customerTable; context: { $implicit: merged(), id: 'merged' }"
        />
      </div>

      <div class="card">
        <h2>3. Sort merged file on descending contract-id</h2>
        <ng-container
          *ngTemplateOutlet="customerTable; context: { $implicit: sorted(), id: 'sorted' }"
        />
        <details>
          <summary>Raw fixed-width records (as DISPLAYed by COBOL)</summary>
          <pre class="output">{{ sortedRaw() }}</pre>
        </details>
      </div>
    </app-example-page>
  `,
})
export class MergeSort {
  protected readonly east = EAST_CUSTOMERS;
  protected readonly west = WEST_CUSTOMERS;
  protected readonly form = inject(NonNullableFormBuilder).group({ sortInputs: [true] });
  private readonly sortInputs = toSignal(this.form.controls.sortInputs.valueChanges, {
    initialValue: true,
  });
  protected readonly merged = computed(() =>
    mergeCustomerFiles(EAST_CUSTOMERS, WEST_CUSTOMERS, this.sortInputs()),
  );
  protected readonly sorted = computed(() => sortByContractIdDesc(this.merged()));
  protected readonly sortedRaw = computed(() => this.sorted().map(toFixedRecord).join('\n'));
}
