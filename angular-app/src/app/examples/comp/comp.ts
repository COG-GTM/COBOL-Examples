import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { compBytes, picNine, picZ9 } from '../../lib/pic';

export interface Representations {
  value: number;
  comp: string;
  compBytes: string;
  display: string;
  edited: string;
}

/** The same PIC 999 value stored as COMP (binary), PIC 999 (display) and PIC ZZ9 (edited). */
export function representations(value: number): Representations {
  return {
    value,
    comp: picNine(value, 3),
    compBytes: compBytes(value, 3).join(' '),
    display: picNine(value, 3),
    edited: picZ9(value, 3),
  };
}

@Component({
  selector: 'app-comp',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="comp">
      <div class="card">
        <h2>MOVE 12 TO ws-comp-val, MULTIPLY BY 2</h2>
        <pre class="output">
COMP: {{ initial.comp }}   (binary bytes: {{ initial.compBytes }})
DISP:{{ initial.display }}
DYNA:{{ initial.edited }}</pre>
      </div>
      <form class="card" [formGroup]="form">
        <h2>INPUT (PIC 999)</h2>
        <div class="form-row">
          <label
            >Enter 0-999 <input type="number" formControlName="input" min="0" max="999"
          /></label>
        </div>
        @if (form.invalid) {
          <p class="bad">Enter a whole number from 0 to 999.</p>
        } @else {
          <pre class="output">
INPUT: {{ entered().display }}
COMP: {{ entered().comp }}   (binary bytes: {{ entered().compBytes }})
DYNA:{{ entered().edited }}</pre>
        }
      </form>
    </app-example-page>
  `,
})
export class CompConversion {
  protected readonly initial = representations(12 * 2);
  protected readonly form = inject(NonNullableFormBuilder).group({
    input: [
      7,
      [Validators.required, Validators.min(0), Validators.max(999), Validators.pattern(/^\d+$/)],
    ],
  });
  private readonly input = toSignal(this.form.controls.input.valueChanges, {
    initialValue: this.form.controls.input.value,
  });
  protected readonly entered = computed(() => representations(Number(this.input() ?? 0)));
}
