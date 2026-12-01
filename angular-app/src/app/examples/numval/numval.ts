import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { numval } from '../../lib/strings';
import { picNine, picNineValue } from '../../lib/pic';

function numvalValidator(control: AbstractControl<string>): ValidationErrors | null {
  return numval(control.value) === null ? { numval: true } : null;
}

@Component({
  selector: 'app-numval',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="numval">
      <form class="card" [formGroup]="form">
        <div class="form-row">
          <label
            >First number (PIC X(10), converted with NUMVAL)
            <input formControlName="first" maxlength="10" />
          </label>
          <label
            >Second number (PIC 9(10))
            <input formControlName="second" maxlength="10" inputmode="numeric" />
          </label>
        </div>
        @if (form.controls.first.invalid) {
          <p class="bad">"{{ form.controls.first.value }}" is not a valid NUMVAL argument.</p>
        }
        @if (form.controls.second.invalid) {
          <p class="bad">The second number must be digits only (unsigned PIC 9).</p>
        }
        <pre class="output">
FUNCTION NUMVAL("{{ values().first }}") = {{ first() ?? 'invalid' }}
ws-9-val                     = {{ secondDisplay() }}
Total: {{ total() ?? '-' }}</pre>
        <p class="muted">
          NUMVAL accepts leading/trailing spaces, a leading or trailing + / -, a trailing CR or DB,
          and a decimal point, e.g. <code> -12.5</code>, <code>12.5-</code>, <code>7 CR</code>.
        </p>
      </form>
    </app-example-page>
  `,
})
export class Numval {
  protected readonly form = inject(NonNullableFormBuilder).group({
    first: ['  12.75', [Validators.required, numvalValidator]],
    second: ['30', [Validators.required, Validators.pattern(/^\d{1,10}$/)]],
  });
  protected readonly values = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly first = computed(() => numval(this.values().first ?? ''));
  private readonly second = computed(() => {
    const raw = this.values().second ?? '';
    return /^\d{1,10}$/.test(raw) ? picNineValue(Number(raw), 10) : null;
  });
  protected readonly secondDisplay = computed(() => {
    const second = this.second();
    return second === null ? 'invalid' : picNine(second, 10);
  });
  protected readonly total = computed(() => {
    const first = this.first();
    const second = this.second();
    return first === null || second === null ? null : first + second;
  });
}
