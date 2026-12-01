import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { COBOL_COLORS, cobolColor } from '../cobol-colors';

export interface ScreenText {
  text: string;
  line: number;
  column: number;
  foreground?: number;
  background?: number;
  /** Which DISPLAY clause this entry demonstrates. */
  clause: string;
  bell?: boolean;
}

const INTEGER = Validators.pattern(/^\d+$/);

export const SCREEN_LINES = 24;
export const SCREEN_COLUMNS = 80;

/** The six DISPLAY statements from display-test.cbl. */
export const DISPLAY_TEST_ENTRIES: readonly ScreenText[] = [
  { text: 'hello world', line: 5, column: 5, clause: 'AT 0505' },
  { text: 'hello world', line: 6, column: 5, clause: 'LINE 06 COLUMN 05' },
  { text: 'hello world', line: 7, column: 5, clause: 'WITH BLANK LINE' },
  { text: 'hello world', line: 8, column: 5, clause: 'WITH ERASE EOL' },
  { text: 'hello world', line: 9, column: 5, clause: 'WITH BELL', bell: true },
  {
    text: 'hello world',
    line: 10,
    column: 5,
    foreground: 6,
    background: 3,
    clause: 'BACKGROUND-COLOR 03 FOREGROUND-COLOR 06 AT 1005',
  },
];

@Component({
  selector: 'app-display-test',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="display-test">
      <div class="card">
        <p>
          The 24x80 terminal is a CSS grid; each DISPLAY becomes an element placed at its line and
          column. Hover an entry to see the original clause.
        </p>
        <div class="screen" [style.--cols]="columns" [style.--lines]="lines">
          @for (entry of entries(); track $index) {
            <span
              class="cell-text"
              [title]="entry.clause"
              [style.grid-row]="entry.line"
              [style.grid-column]="entry.column + ' / span ' + entry.text.length"
              [style.color]="entry.foreground === undefined ? null : color(entry.foreground)"
              [style.background]="entry.background === undefined ? null : color(entry.background)"
              >{{ entry.text }}</span
            >
          }
        </div>
        <button type="button" class="secondary" (click)="ringBell()">
          Ring the bell (WITH BELL)
        </button>
        @if (bellRung()) {
          <span class="muted"> *ding*</span>
        }
      </div>

      <form class="card" [formGroup]="form" (ngSubmit)="add()">
        <h2>DISPLAY your own text</h2>
        <div class="form-row">
          <label>Text <input formControlName="text" maxlength="80" /></label>
          <label>Line (1-{{ lines }}) <input type="number" formControlName="line" /></label>
          <label>Column (1-{{ columns }}) <input type="number" formControlName="column" /></label>
          <label
            >Foreground
            <select formControlName="foreground">
              @for (c of colors; track c.code) {
                <option [ngValue]="c.code">{{ c.code }} {{ c.name }}</option>
              }
            </select>
          </label>
          <label
            >Background
            <select formControlName="background">
              @for (c of colors; track c.code) {
                <option [ngValue]="c.code">{{ c.code }} {{ c.name }}</option>
              }
            </select>
          </label>
          <button type="submit" [disabled]="form.invalid">Display</button>
          <button type="button" class="secondary" (click)="reset()">Reset screen</button>
        </div>
        <p class="muted mono">{{ statement() }}</p>
      </form>
    </app-example-page>
  `,
  styles: `
    .screen {
      display: grid;
      grid-template-columns: repeat(var(--cols), 1ch);
      grid-template-rows: repeat(var(--lines), 1.25em);
      background: #000;
      color: #e6e6e6;
      font-family: ui-monospace, Menlo, Consolas, monospace;
      padding: 0.5rem;
      overflow-x: auto;
      width: max-content;
      max-width: 100%;
      margin-bottom: 0.75rem;
    }
    .cell-text {
      white-space: pre;
      overflow: hidden;
    }
  `,
})
export class DisplayTest {
  protected readonly lines = SCREEN_LINES;
  protected readonly columns = SCREEN_COLUMNS;
  protected readonly colors = COBOL_COLORS;
  protected readonly color = cobolColor;
  protected readonly entries = signal<ScreenText[]>([...DISPLAY_TEST_ENTRIES]);
  protected readonly bellRung = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    text: ['hello angular', Validators.required],
    line: [12, [Validators.required, Validators.min(1), Validators.max(SCREEN_LINES), INTEGER]],
    column: [5, [Validators.required, Validators.min(1), Validators.max(SCREEN_COLUMNS), INTEGER]],
    foreground: [7],
    background: [1],
  });

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly statement = computed(() => {
    const v = this.formValue();
    const pos = `${String(v.line).padStart(2, '0')}${String(v.column).padStart(2, '0')}`;
    return `DISPLAY "${v.text}" FOREGROUND-COLOR ${v.foreground} BACKGROUND-COLOR ${v.background} AT ${pos}`;
  });

  add(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const text = v.text.slice(0, SCREEN_COLUMNS - v.column + 1);
    this.entries.update((entries) => [...entries, { ...v, text, clause: this.statement() }]);
  }

  reset(): void {
    this.entries.set([...DISPLAY_TEST_ENTRIES]);
  }

  ringBell(): void {
    this.bellRung.set(true);
    setTimeout(() => this.bellRung.set(false), 600);
    const AudioCtx = globalThis.AudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    osc.onended = () => void ctx.close();
  }
}
