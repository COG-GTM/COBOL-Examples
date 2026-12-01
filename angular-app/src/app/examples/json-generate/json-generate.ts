import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { byteLength, jsonGenerate } from '../../lib/generate';
import { DEFAULT_WS_RECORD, toWsRecord } from '../record-form';

@Component({
  selector: 'app-json-generate',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="json-generate">
      <form class="card" [formGroup]="form">
        <div class="form-row">
          <label>ws-record-name (X(10)) <input formControlName="name" maxlength="10" /></label>
          <label>ws-record-value (X(10)) <input formControlName="value" maxlength="10" /></label>
          <label>ws-record-blank (X(10)) <input formControlName="blank" maxlength="10" /></label>
          <label class="inline"
            ><input type="checkbox" formControlName="enabled" /> ws-record-flag-enabled</label
          >
        </div>
      </form>
      <div class="card">
        <p class="ok">JSON document successfully generated.</p>
        <pre class="output" data-testid="json-output">{{ json() }}</pre>
        <p>JSON output character count (COUNT IN, UTF-8 bytes): {{ byteLength(json()) }}</p>
        <h3>Pretty-printed</h3>
        <pre class="output">{{ pretty() }}</pre>
      </div>
    </app-example-page>
  `,
})
export class JsonGenerate {
  protected readonly byteLength = byteLength;
  protected readonly form = inject(NonNullableFormBuilder).group({ ...DEFAULT_WS_RECORD });
  private readonly values = toSignal(this.form.valueChanges, { initialValue: DEFAULT_WS_RECORD });
  protected readonly json = computed(() =>
    jsonGenerate(toWsRecord({ ...DEFAULT_WS_RECORD, ...this.values() })),
  );
  protected readonly pretty = computed(() => JSON.stringify(JSON.parse(this.json()), null, 2));
}
