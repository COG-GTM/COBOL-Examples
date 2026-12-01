import { Component, computed, HostListener, signal } from '@angular/core';
import { ExamplePage } from '../../shared/example-page';
import { COBOL_COLORS, cobolColor } from '../cobol-colors';

export const CANVAS_LINES = 18;
export const CANVAS_COLUMNS = 80;

@Component({
  selector: 'app-mouse',
  imports: [ExamplePage],
  template: `
    <app-example-page path="mouse">
      <div class="card">
        <p class="help">
          Hold the left mouse button to draw with the current colour. Press number keys
          <kbd>0</kbd>-<kbd>7</kbd> to change colour, <kbd>Esc</kbd> to stop drawing (like exiting
          the COBOL program) and <kbd>C</kbd> to clear.
        </p>
        <div
          class="canvas"
          role="grid"
          aria-label="Drawing grid"
          (pointerdown)="onPointerDown($event)"
          (pointerover)="onPointerOver($event)"
        >
          @for (cell of cells(); track $index) {
            <span
              class="cell"
              [attr.data-index]="$index"
              [style.background]="cell === null ? null : color(cell)"
            ></span>
          }
        </div>
        <div class="status">
          Current draw color:
          <span class="swatch" [style.background]="color(drawColor())"></span>
          {{ drawColorName() }}
          @if (stopped()) {
            <strong class="bad"> - stopped (Esc). Click "Resume" to keep drawing.</strong>
            <button type="button" class="secondary" (click)="stopped.set(false)">Resume</button>
          }
        </div>
        <div class="palette">
          @for (c of colors; track c.code) {
            <button
              type="button"
              class="secondary"
              [class.active]="c.code === drawColor()"
              (click)="drawColor.set(c.code)"
            >
              <span class="swatch" [style.background]="c.css"></span> {{ c.code }}
            </button>
          }
        </div>
        <p class="muted">
          Last mouse position: line {{ cursor().line }}, column {{ cursor().column }}
        </p>
      </div>
    </app-example-page>
  `,
  styles: `
    .canvas {
      display: grid;
      grid-template-columns: repeat(80, minmax(6px, 12px));
      grid-auto-rows: 14px;
      background: #000;
      user-select: none;
      touch-action: none;
      cursor: crosshair;
      width: max-content;
      max-width: 100%;
      overflow: auto;
    }
    .swatch {
      display: inline-block;
      width: 1em;
      height: 1em;
      vertical-align: middle;
      border: 1px solid #999;
    }
    .status,
    .palette {
      margin-top: 0.75rem;
      display: flex;
      gap: 0.4rem;
      align-items: center;
      flex-wrap: wrap;
    }
    .palette button.active {
      outline: 2px solid #1c64d6;
    }
    kbd {
      border: 1px solid var(--border);
      border-radius: 3px;
      padding: 0 0.3em;
      background: #fff;
    }
  `,
})
export class MouseExample {
  protected readonly colors = COBOL_COLORS;
  protected readonly color = cobolColor;
  protected readonly drawColor = signal(1);
  protected readonly drawColorName = computed(() => COBOL_COLORS[this.drawColor()].name);
  protected readonly stopped = signal(false);
  protected readonly cursor = signal({ line: 0, column: 0 });
  protected readonly cells = signal<(number | null)[]>(
    Array.from({ length: CANVAS_LINES * CANVAS_COLUMNS }, () => null),
  );
  private mouseDown = false;

  @HostListener('window:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (event.ctrlKey || event.metaKey || event.altKey || target?.closest('input, textarea'))
      return;
    if (/^[0-9]$/.test(event.key)) {
      this.drawColor.set(Math.min(Number(event.key), 7));
    } else if (event.key === 'Escape') {
      this.stopped.set(true);
    } else if (event.key.toLowerCase() === 'c') {
      this.cells.set(this.cells().map(() => null));
    }
  }

  @HostListener('window:pointerup')
  onPointerUp(): void {
    this.mouseDown = false;
  }

  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.mouseDown = true;
    this.paint(event);
  }

  onPointerOver(event: PointerEvent): void {
    if (this.mouseDown) this.paint(event);
  }

  paintCell(index: number): void {
    if (this.stopped() || index < 0 || index >= CANVAS_LINES * CANVAS_COLUMNS) return;
    this.cursor.set({
      line: Math.floor(index / CANVAS_COLUMNS) + 1,
      column: (index % CANVAS_COLUMNS) + 1,
    });
    this.cells.update((cells) => {
      const next = [...cells];
      next[index] = this.drawColor();
      return next;
    });
  }

  private paint(event: PointerEvent): void {
    const index = (event.target as HTMLElement).dataset['index'];
    if (index !== undefined) this.paintCell(Number(index));
  }
}
