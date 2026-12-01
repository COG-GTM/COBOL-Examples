import { Component, ElementRef, inject, OnDestroy, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ExamplePage } from '../../shared/example-page';
import { acceptFromValues } from '../../lib/accept-from';
import { picX } from '../../lib/pic';

/** ws-input is PIC X(16) in accept.cbl and accept-secure.cbl. */
export const INPUT_LENGTH = 16;
export const TIMEOUT_SECONDS = 3;
const ENV_KEY = 'COB_TEST_ENV_KEY';

type Field = 'simple' | 'autoSkip' | 'noEcho' | 'secure' | 'upper';

@Component({
  selector: 'app-accept',
  imports: [ExamplePage, ReactiveFormsModule, RouterLink],
  template: `
    <app-example-page path="accept">
      <form class="card" [formGroup]="form" (ngSubmit)="accept('simple')">
        <h2>Simple ACCEPT</h2>
        <div class="form-row">
          <label>Enter a value <input formControlName="simple" [maxlength]="max" /></label>
          <button type="submit">Accept</button>
        </div>
        <p class="mono">You entered: {{ results().simple }}</p>
      </form>

      <div class="card" [formGroup]="form">
        <h2>ACCEPT ... TIMEOUT {{ timeoutSeconds }}</h2>
        <div class="form-row">
          <button type="button" (click)="startTimeout()" [disabled]="countdown() > 0">Start</button>
          <label
            >Enter value or wait {{ timeoutSeconds }} seconds
            <input
              formControlName="timeout"
              [maxlength]="max"
              (keydown.enter)="finishTimeout(false); $event.preventDefault()"
            />
          </label>
          @if (countdown() > 0) {
            <span class="muted">{{ countdown() }}s left</span>
          }
        </div>
        <p class="mono">You entered: {{ timeoutResult() }}</p>
      </div>

      <form
        class="card"
        [formGroup]="form"
        (ngSubmit)="accept('autoSkip'); accept('noEcho'); accept('secure'); accept('upper')"
      >
        <h2>Screen-mode ACCEPT clauses</h2>
        <div class="grid-2">
          <label
            >AUTO-SKIP: focus moves on after {{ max }} characters
            <input formControlName="autoSkip" [maxlength]="max" (input)="autoSkip($event)" />
          </label>
          <label
            >NO-ECHO: nothing is shown while typing
            <input
              #noEcho
              formControlName="noEcho"
              class="no-echo"
              [maxlength]="max"
              autocomplete="off"
            />
          </label>
          <label
            >SECURE: characters shown as asterisks
            <input type="password" formControlName="secure" [maxlength]="max" autocomplete="off" />
          </label>
          <label
            >UPPER: converted to upper case
            <input formControlName="upper" [maxlength]="max" (input)="upperCase()" />
          </label>
        </div>
        <p><button type="submit">Accept all</button></p>
        <pre class="output">
AUTO-SKIP  You entered: {{ results().autoSkip }}
NO-ECHO    You entered: {{ results().noEcho }}
SECURE     You entered: {{ results().secure }}
UPPER      You entered: {{ results().upper }}</pre>
      </form>

      <div class="card">
        <h2>ACCEPT ... FROM (accept_from.cbl)</h2>
        <p><button type="button" class="secondary" (click)="refreshFrom()">Refresh</button></p>
        <table class="data">
          <tbody>
            @for (row of fromRows(); track row[0]) {
              <tr>
                <th>accept from {{ row[0] }}</th>
                <td class="mono">{{ row[1] }}</td>
              </tr>
            }
            <tr>
              <th>accept from lines / columns</th>
              <td class="mono">
                viewport {{ viewport().width }} x {{ viewport().height }} px (see
                <a routerLink="/screen-size">Screen size</a>)
              </td>
            </tr>
            <tr>
              <th>accept from command-line</th>
              <td>See <a routerLink="/read-command-args">Command-line arguments</a></td>
            </tr>
            <tr>
              <th>accept from user name</th>
              <td class="muted">Not exposed to web pages by browsers.</td>
            </tr>
          </tbody>
        </table>
        <h3>Environment variables</h3>
        <p class="mono">accept from environment "{{ envKey }}": {{ envValue() || '(not set)' }}</p>
        <button type="button" class="secondary" (click)="setEnv()">
          set environment "{{ envKey }}" to "NOW SET!"
        </button>
      </div>
    </app-example-page>
  `,
  styles: `
    .no-echo {
      color: transparent;
      caret-color: #102a43;
    }
  `,
})
export class AcceptExample implements OnDestroy {
  protected readonly max = INPUT_LENGTH;
  protected readonly timeoutSeconds = TIMEOUT_SECONDS;
  protected readonly envKey = ENV_KEY;

  protected readonly form = inject(NonNullableFormBuilder).group({
    simple: [''],
    timeout: [{ value: '', disabled: true }],
    autoSkip: [''],
    noEcho: [''],
    secure: [''],
    upper: [''],
  });

  protected readonly results = signal<Record<Field, string>>({
    simple: '',
    autoSkip: '',
    noEcho: '',
    secure: '',
    upper: '',
  });
  protected readonly countdown = signal(0);
  protected readonly timeoutResult = signal('');
  protected readonly fromRows = signal(Object.entries(acceptFromValues(new Date())));
  protected readonly viewport = signal({ width: window.innerWidth, height: window.innerHeight });
  private readonly environment = new Map<string, string>();
  protected readonly envValue = signal('');

  private readonly noEchoInput = viewChild.required<ElementRef<HTMLInputElement>>('noEcho');
  private timer?: ReturnType<typeof setInterval>;

  accept(field: Field): void {
    const value = picX(this.form.controls[field].value, INPUT_LENGTH).trimEnd();
    this.results.update((r) => ({ ...r, [field]: value }));
  }

  startTimeout(): void {
    this.form.controls.timeout.reset('');
    this.form.controls.timeout.enable();
    this.timeoutResult.set('');
    this.countdown.set(TIMEOUT_SECONDS);
    this.timer = setInterval(() => {
      this.countdown.update((s) => s - 1);
      if (this.countdown() <= 0) this.finishTimeout(true);
    }, 1000);
  }

  finishTimeout(timedOut: boolean): void {
    if (this.form.controls.timeout.disabled) return;
    clearInterval(this.timer);
    this.countdown.set(0);
    const value = this.form.controls.timeout.value.trimEnd();
    this.timeoutResult.set(timedOut ? `${value} (timed out)` : value);
    this.form.controls.timeout.disable();
  }

  autoSkip(event: Event): void {
    if ((event.target as HTMLInputElement).value.length >= INPUT_LENGTH) {
      this.noEchoInput().nativeElement.focus();
    }
  }

  upperCase(): void {
    const control = this.form.controls.upper;
    control.setValue(control.value.toUpperCase(), { emitEvent: false });
  }

  refreshFrom(): void {
    this.fromRows.set(Object.entries(acceptFromValues(new Date())));
    this.viewport.set({ width: window.innerWidth, height: window.innerHeight });
  }

  setEnv(): void {
    this.environment.set(ENV_KEY, 'NOW SET!');
    this.envValue.set(this.environment.get(ENV_KEY) ?? '');
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }
}
