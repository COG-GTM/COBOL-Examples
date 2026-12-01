import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { cobolTrim, isNumericClass } from '../../lib/strings';
import { picX, picXJustifiedRight, showSpaces } from '../../lib/pic';

/** ws-user-input is PIC X(10). */
export const FIELD_LENGTH = 10;

export interface NumericCheck {
  label: string;
  explanation: string;
  stored: string;
  numeric: boolean;
}

/** The three approaches from is_numeric.cbl applied to the same input. */
export function numericChecks(input: string): NumericCheck[] {
  const plain = picX(input, FIELD_LENGTH);
  const zeroFilled = picXJustifiedRight(input, FIELD_LENGTH).replace(/^ +/, (s) =>
    '0'.repeat(s.length),
  );
  const trimmed = cobolTrim(plain);
  return [
    {
      label: 'plain',
      explanation: 'PIC X(10) is space-padded, so trailing spaces fail the test.',
      stored: plain,
      numeric: isNumericClass(plain),
    },
    {
      label: 'right justify, zero fill',
      explanation: 'JUSTIFIED RIGHT, then INSPECT ... REPLACING LEADING SPACES BY "0".',
      stored: zeroFilled,
      numeric: isNumericClass(zeroFilled),
    },
    {
      label: 'trim',
      explanation: 'FUNCTION TRIM removes surrounding spaces before the test.',
      stored: trimmed,
      numeric: isNumericClass(trimmed),
    },
  ];
}

@Component({
  selector: 'app-is-numeric',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="is-numeric">
      <form class="card" [formGroup]="form">
        <div class="form-row">
          <label
            >Enter a value (max {{ length }} chars)
            <input formControlName="value" [maxlength]="length"
          /></label>
        </div>
        <table class="data">
          <thead>
            <tr>
              <th>Approach</th>
              <th>Stored value (· = space)</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            @for (check of checks(); track check.label) {
              <tr>
                <td>
                  <strong>{{ check.label }}</strong>
                  <div class="muted">{{ check.explanation }}</div>
                </td>
                <td class="mono">{{ show(check.stored) }}</td>
                <td [class.ok]="check.numeric" [class.bad]="!check.numeric">
                  {{ check.numeric ? 'is numeric!' : 'is not numeric.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </form>
    </app-example-page>
  `,
})
export class IsNumeric {
  protected readonly length = FIELD_LENGTH;
  protected readonly show = showSpaces;
  protected readonly form = inject(NonNullableFormBuilder).group({ value: ['123'] });
  private readonly value = toSignal(this.form.controls.value.valueChanges, {
    initialValue: this.form.controls.value.value,
  });
  protected readonly checks = computed(() => numericChecks(this.value()));
}
