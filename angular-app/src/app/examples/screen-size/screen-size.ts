import {
  Component,
  computed,
  ElementRef,
  HostListener,
  signal,
  viewChild,
  afterNextRender,
} from '@angular/core';
import { ExamplePage } from '../../shared/example-page';
import { picZ9 } from '../../lib/pic';

@Component({
  selector: 'app-screen-size',
  imports: [ExamplePage],
  template: `
    <app-example-page path="screen-size">
      <div class="card">
        <p>
          <code>ACCEPT ... FROM LINES/COLUMNS</code> and <code>CBL_GET_SCR_SIZE</code> report the
          terminal size. In the browser the viewport plays that role. Resize the window and the
          values update immediately (no need to press Enter).
        </p>
        <pre class="output">
Current screen size:
Columns: {{ columnsDisplay() }}
  Lines: {{ linesDisplay() }}</pre>
        <table class="data">
          <tbody>
            <tr>
              <th>Viewport (CSS px)</th>
              <td>{{ width() }} x {{ height() }}</td>
            </tr>
            <tr>
              <th>Character cell (monospace)</th>
              <td>{{ charWidth().toFixed(2) }} x {{ charHeight().toFixed(2) }} px</td>
            </tr>
            <tr>
              <th>Device pixel ratio</th>
              <td>{{ pixelRatio() }}</td>
            </tr>
          </tbody>
        </table>
        <span class="probe" #probe>M</span>
      </div>
    </app-example-page>
  `,
  styles: `
    .probe {
      position: absolute;
      visibility: hidden;
      font-family: ui-monospace, Menlo, Consolas, monospace;
      line-height: 1.2;
    }
  `,
})
export class ScreenSize {
  protected readonly width = signal(window.innerWidth);
  protected readonly height = signal(window.innerHeight);
  protected readonly pixelRatio = signal(window.devicePixelRatio);
  protected readonly charWidth = signal(8);
  protected readonly charHeight = signal(16);
  protected readonly columns = computed(() => Math.floor(this.width() / this.charWidth()));
  protected readonly lines = computed(() => Math.floor(this.height() / this.charHeight()));
  protected readonly columnsDisplay = computed(() => picZ9(this.columns(), 3));
  protected readonly linesDisplay = computed(() => picZ9(this.lines(), 3));

  private readonly probe = viewChild.required<ElementRef<HTMLSpanElement>>('probe');

  constructor() {
    afterNextRender(() => this.measureCharacter());
  }

  @HostListener('window:resize')
  onResize(): void {
    this.width.set(window.innerWidth);
    this.height.set(window.innerHeight);
    this.pixelRatio.set(window.devicePixelRatio);
  }

  private measureCharacter(): void {
    const rect = this.probe().nativeElement.getBoundingClientRect();
    if (rect.width > 0) this.charWidth.set(rect.width);
    if (rect.height > 0) this.charHeight.set(rect.height);
  }
}
