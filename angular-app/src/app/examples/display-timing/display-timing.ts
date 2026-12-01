import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ExamplePage } from '../../shared/example-page';
import { summarize, TimingSummary } from '../../lib/timing';

const MAX_ROWS = 20;
const MAX_COLS = 80;
const TIMES_TO_RUN = 10;
const REFRESHES_PER_RUN = 100;

export interface StrategyResult {
  name: string;
  description: string;
  durations: number[];
  summary: TimingSummary;
}

@Component({
  selector: 'app-display-timing',
  imports: [ExamplePage, DecimalPipe],
  template: `
    <app-example-page path="display-timing">
      <div class="card">
        <p>
          The COBOL program fills a {{ rows }}x{{ cols }} screen with "&#64;" {{ refreshes }} times
          per run, {{ runs }} runs each, once with <code>DISPLAY ... AT position</code> and once
          with <code>DISPLAY ... LINE/COLUMN</code>, then prints per-run durations and the average.
          Here the two strategies are writing the whole screen as one string vs. writing each cell.
        </p>
        <button type="button" (click)="start()" [disabled]="running()">
          {{ running() ? 'Running...' : 'Start' }}
        </button>
        <span class="muted"> {{ status() }}</span>
      </div>

      <div class="card">
        <pre class="screen" #wholeScreen></pre>
        <div class="cells" #cellScreen>
          @for (cell of cells; track $index) {
            <span>&nbsp;</span>
          }
        </div>
      </div>

      @for (result of results(); track result.name) {
        <div class="card">
          <h2>{{ result.name }}</h2>
          <p class="muted">{{ result.description }}</p>
          <table class="data">
            <thead>
              <tr>
                <th>Run</th>
                <th>Duration (ms)</th>
              </tr>
            </thead>
            <tbody>
              @for (d of result.durations; track $index) {
                <tr>
                  <td>{{ $index + 1 }}</td>
                  <td>{{ d | number: '1.2-2' }}</td>
                </tr>
              }
            </tbody>
          </table>
          <p class="summary">
            Average: <strong>{{ result.summary.average | number: '1.2-2' }} ms</strong> (min
            {{ result.summary.min | number: '1.2-2' }}, max
            {{ result.summary.max | number: '1.2-2' }})
          </p>
        </div>
      }
    </app-example-page>
  `,
  styles: `
    .screen,
    .cells {
      font-family: ui-monospace, Menlo, Consolas, monospace;
      background: #000;
      color: #4fd1c5;
      line-height: 1.1;
      font-size: 10px;
      margin: 0 0 0.5rem;
      width: max-content;
      max-width: 100%;
      overflow: hidden;
    }
    .screen {
      min-height: calc(20 * 1.1em);
    }
    .cells {
      display: grid;
      grid-template-columns: repeat(80, 1ch);
    }
  `,
})
export class DisplayTiming {
  protected readonly rows = MAX_ROWS;
  protected readonly cols = MAX_COLS;
  protected readonly runs = TIMES_TO_RUN;
  protected readonly refreshes = REFRESHES_PER_RUN;
  protected readonly cells = Array.from({ length: MAX_ROWS * MAX_COLS });

  protected readonly running = signal(false);
  protected readonly status = signal('Press Start to begin.');
  protected readonly results = signal<StrategyResult[]>([]);

  private readonly wholeScreen = viewChild.required<ElementRef<HTMLPreElement>>('wholeScreen');
  private readonly cellScreen = viewChild.required<ElementRef<HTMLDivElement>>('cellScreen');

  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
  }

  async start(): Promise<void> {
    this.running.set(true);
    this.results.set([]);
    const pre = this.wholeScreen().nativeElement;
    const spans = Array.from(this.cellScreen().nativeElement.children) as HTMLElement[];

    const strategies = [
      {
        name: 'Whole-screen write',
        description: 'One textContent assignment per refresh (like DISPLAY ... AT a position).',
        paint: (ch: string) => {
          pre.textContent = (ch.repeat(MAX_COLS) + '\n').repeat(MAX_ROWS);
        },
      },
      {
        name: 'Per-cell write',
        description: 'One DOM write per row/column (like DISPLAY ... LINE row COLUMN col).',
        paint: (ch: string) => {
          for (let row = 0; row < MAX_ROWS; row++) {
            for (let col = 0; col < MAX_COLS; col++) spans[row * MAX_COLS + col].textContent = ch;
          }
        },
      },
    ];

    for (const strategy of strategies) {
      const durations: number[] = [];
      for (let run = 1; run <= TIMES_TO_RUN; run++) {
        this.status.set(`${strategy.name}: run ${run} of ${TIMES_TO_RUN}`);
        await nextFrame();
        if (this.destroyed) return;
        const startTime = performance.now();
        for (let refresh = 0; refresh < REFRESHES_PER_RUN; refresh++) {
          strategy.paint(refresh % 2 ? '@' : '#');
        }
        durations.push(performance.now() - startTime);
      }
      this.results.update((r) => [
        ...r,
        {
          name: strategy.name,
          description: strategy.description,
          durations,
          summary: summarize(durations),
        },
      ]);
    }
    this.status.set('Done.');
    this.running.set(false);
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}
