import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { showSpaces } from '../../lib/pic';
import { dataTypeViews, sampleCustomers } from './customers';

@Component({
  selector: 'app-redefines',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="redefines">
      <div class="card">
        <h2>Customer records</h2>
        <p>
          Each record keeps its name in one 30-byte buffer. A person reads it as first X(10) + last
          X(20); a corporation reads the same bytes as one X(30). In TypeScript the record type is a
          discriminated union (<code>type: 'person' | 'corp'</code>). Record 3 is a person whose
          corp name was written, so the first/last view splits it.
        </p>
        <table class="data">
          <thead>
            <tr>
              <th>#</th>
              <th>Type</th>
              <th>Typed view</th>
              <th>Raw name bytes (· = space)</th>
              <th>Address</th>
            </tr>
          </thead>
          <tbody>
            @for (record of customers; track $index) {
              @let c = record.toCustomer();
              <tr>
                <td>{{ $index + 1 }}</td>
                <td>{{ c.type === 'person' ? 'PERSON' : 'CORP' }}</td>
                <td class="mono">
                  @switch (c.type) {
                    @case ('person') {
                      First Name: {{ c.firstName.trimEnd() }}<br />Last Name:
                      {{ c.lastName.trimEnd() }}
                    }
                    @case ('corp') {
                      Company name: {{ c.corpName.trimEnd() }}
                    }
                  }
                </td>
                <td class="mono">{{ show(record.corpName) }}</td>
                <td>{{ c.address.street }}<br />{{ c.address.state }}, {{ c.address.zip }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <form class="card" [formGroup]="form">
        <h2>Redefines with different data types</h2>
        <p>
          A 10-byte X(10) field redefined as an 8-byte COMP-2 (IEEE double) - the same
          <code>ArrayBuffer</code> read through text and <code>DataView.getFloat64</code>.
        </p>
        <div class="grid-2">
          <div>
            <label>Write text into X(10) <input formControlName="text" maxlength="10" /></label>
            <pre class="output">
ws-data-disp-value x(10):  {{ textViews().asText }}
ws-data-comp-value comp-2: {{ textViews().asFloat }}
bytes: {{ textViews().hex.join(' ') }}</pre>
          </div>
          <div>
            <label
              >Write a number into COMP-2 <input type="number" formControlName="float"
            /></label>
            <pre class="output">
ws-data-disp-value x(10):  {{ floatViews().asText }}
ws-data-comp-value comp-2: {{ floatViews().asFloat }}
bytes: {{ floatViews().hex.join(' ') }}</pre>
          </div>
        </div>
      </form>
    </app-example-page>
  `,
})
export class Redefines {
  protected readonly show = showSpaces;
  protected readonly customers = sampleCustomers();
  protected readonly form = inject(NonNullableFormBuilder).group({
    text: ['ABC123'],
    float: [12345.63],
  });
  private readonly values = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly textViews = computed(() => dataTypeViews({ text: this.values().text ?? '' }));
  protected readonly floatViews = computed(() =>
    dataTypeViews({ float: Number(this.values().float ?? 0) }),
  );
}
