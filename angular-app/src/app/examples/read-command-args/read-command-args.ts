import { Component, computed, effect, inject, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ExamplePage } from '../../shared/example-page';
import { splitCommandLine, tallyAll } from '../../lib/strings';

@Component({
  selector: 'app-read-command-args',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="read-command-args">
      <form class="card" [formGroup]="form" (ngSubmit)="run()">
        <p>
          A web page has no command line, so the URL query string <code>?args=...</code> plays that
          role. Pass <code>--test</code> for a special message.
        </p>
        <div class="form-row">
          <label class="grow"
            >Arguments <input formControlName="args" placeholder='--test "hello world" 42'
          /></label>
          <button type="submit">Run</button>
        </div>
      </form>

      <div class="card">
        <h2>read_cmd_line_args</h2>
        <pre class="output">
Full command line args: {{ commandLine() }}
@if (hasTestFlag()) {You entered the '--test' cmd arg!}</pre>
        <h2>read_specific_cmd_line_args</h2>
        <p class="muted">accept from argument-number: {{ argv().length }}</p>
        <table class="data">
          <thead>
            <tr>
              <th>argument-number</th>
              <th>argument-value</th>
            </tr>
          </thead>
          <tbody>
            @for (arg of argv(); track $index) {
              <tr>
                <td>{{ $index + 1 }}</td>
                <td class="mono">{{ arg }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="2" class="muted">No arguments.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </app-example-page>
  `,
  styles: `
    .grow {
      flex: 1;
      min-width: 260px;
    }
  `,
})
export class ReadCommandArgs {
  private readonly router = inject(Router);
  /** Bound from the ?args= query parameter via withComponentInputBinding. */
  readonly args = input<string | string[] | undefined>();

  protected readonly commandLine = computed(() => {
    const args = this.args();
    return Array.isArray(args) ? args.join(' ') : (args ?? '');
  });
  protected readonly argv = computed(() => splitCommandLine(this.commandLine()));
  protected readonly hasTestFlag = computed(() => tallyAll(this.commandLine(), '--test') > 0);

  protected readonly form = inject(NonNullableFormBuilder).group({ args: [''] });

  constructor() {
    effect(() => this.form.controls.args.setValue(this.commandLine(), { emitEvent: false }));
  }

  run(): void {
    const args = this.form.controls.args.value.trim();
    void this.router.navigate([], { queryParams: { args: args || null } });
  }
}
