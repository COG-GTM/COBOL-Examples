import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { cobolTrim, TrimMode } from '../../lib/strings';
import { picX, showSpaces } from '../../lib/pic';

/** ws-test-string-1 / ws-test-string-2 are PIC X(30). */
export const FIELD_LENGTH = 30;

export interface TrimRow {
  label: string;
  display: string;
  movedToField: string;
}

export function trimRows(value: string): TrimRow[] {
  const field = picX(value, FIELD_LENGTH);
  const modes: [string, TrimMode | null][] = [
    ['no trim', null],
    ['TRIM', 'both'],
    ['TRIM LEADING', 'leading'],
    ['TRIM TRAILING', 'trailing'],
  ];
  return modes.map(([label, mode]) => {
    const result = mode ? cobolTrim(field, mode) : field;
    return { label, display: `--${result}--`, movedToField: picX(result, FIELD_LENGTH) };
  });
}

@Component({
  selector: 'app-trim',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="trim">
      <form class="card" [formGroup]="form">
        <div class="form-row">
          <label class="grow"
            >Test string (stored in PIC X({{ length }}))
            <input formControlName="value" [maxlength]="length" class="mono" />
          </label>
        </div>
        <table class="data">
          <thead>
            <tr>
              <th>Function</th>
              <th>DISPLAY "--" result "--"</th>
              <th>MOVE result TO PIC X({{ length }}) (· = space)</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.label) {
              <tr>
                <td>{{ row.label }}</td>
                <td class="mono pre">{{ row.display }}</td>
                <td class="mono">{{ show(row.movedToField) }}</td>
              </tr>
            }
          </tbody>
        </table>
        <p class="muted">
          Moving a trimmed value into a fixed-length field pads it with spaces again, which is why
          the original program fills the target with "*" before each MOVE to make that visible.
        </p>
      </form>
    </app-example-page>
  `,
  styles: `
    .grow {
      flex: 1;
    }
    .pre {
      white-space: pre;
    }
  `,
})
export class Trim {
  protected readonly length = FIELD_LENGTH;
  protected readonly show = showSpaces;
  protected readonly form = inject(NonNullableFormBuilder).group({
    value: ['    hello world       '],
  });
  private readonly value = toSignal(this.form.controls.value.valueChanges, {
    initialValue: this.form.controls.value.value,
  });
  protected readonly rows = computed(() => trimRows(this.value()));
}
