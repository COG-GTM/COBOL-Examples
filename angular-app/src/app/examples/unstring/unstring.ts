import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { unstring } from '../../lib/unstring';
import { showSpaces } from '../../lib/pic';
import { unstringExamples } from './unstring-examples';

const DELIMITER_KEYWORDS: Record<string, string> = { SPACE: ' ', COMMA: ',' };

/** Parses "COMMA, |, SPACE" into delimiter strings. */
export function parseDelimiters(text: string): string[] {
  return text
    .split(',')
    .map((d) => DELIMITER_KEYWORDS[d.trim().toUpperCase()] ?? d.trim())
    .filter((d) => d.length > 0);
}

@Component({
  selector: 'app-unstring',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="unstring">
      <form class="card" [formGroup]="form">
        <h2>Try it</h2>
        <div class="form-row">
          <label class="grow">Source string <input formControlName="source" class="mono" /></label>
          <label
            >Delimiters (comma separated; SPACE, COMMA keywords)
            <input formControlName="delimiters"
          /></label>
          <label class="inline"
            ><input type="checkbox" formControlName="all" /> DELIMITED BY ALL</label
          >
        </div>
        <div class="form-row">
          <label
            >Destination fields <input type="number" formControlName="fields" min="1" max="20"
          /></label>
          <label
            >Field length <input type="number" formControlName="length" min="1" max="50"
          /></label>
          <label>Starting pointer <input type="number" formControlName="pointer" min="1" /></label>
        </div>
        @if (form.valid) {
          <table class="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Value (· = space)</th>
                <th>DELIMITER IN</th>
                <th>COUNT IN</th>
              </tr>
            </thead>
            <tbody>
              @for (field of result().fields; track $index) {
                <tr>
                  <td>{{ $index + 1 }}</td>
                  <td class="mono">{{ show(field.value) }}</td>
                  <td class="mono">{{ field.delimiter ? show(field.delimiter) : '(end)' }}</td>
                  <td>{{ field.count }}</td>
                </tr>
              }
            </tbody>
          </table>
          <p>
            POINTER: {{ result().pointer }} &middot; TALLYING: {{ result().tallying }} &middot;
            <span [class.bad]="result().overflow" [class.ok]="!result().overflow">{{
              result().overflow ? 'ON OVERFLOW' : 'NOT ON OVERFLOW'
            }}</span>
          </p>
        } @else {
          <p class="bad">Check the inputs: fields 1-20, length 1-50, pointer at least 1.</p>
        }
      </form>

      <h2>Examples from unstring.cbl</h2>
      @for (example of examples; track example.title) {
        <div class="card">
          <h3>{{ example.title }}</h3>
          <pre class="output">
SOURCE: {{ example.source }}
{{
              example.lines.join(
                '
'
              )
            }}</pre>
        </div>
      }
    </app-example-page>
  `,
  styles: `
    .grow {
      flex: 1;
      min-width: 240px;
    }
  `,
})
export class Unstring {
  protected readonly show = showSpaces;
  protected readonly examples = unstringExamples();
  protected readonly form = inject(NonNullableFormBuilder).group({
    source: ['alpha,beta||gamma delta'],
    delimiters: ['COMMA, |, SPACE'],
    all: [true],
    fields: [4, [Validators.required, Validators.min(1), Validators.max(20)]],
    length: [8, [Validators.required, Validators.min(1), Validators.max(50)]],
    pointer: [1, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
  });
  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly result = computed(() => {
    const v = { ...this.form.getRawValue(), ...this.value() };
    return unstring(v.source, {
      delimiters: parseDelimiters(v.delimiters).map((d) => ({ value: d, all: v.all })),
      into: Array.from({ length: v.fields }, () => ({ length: v.length })),
      pointer: v.pointer,
    });
  });
}
