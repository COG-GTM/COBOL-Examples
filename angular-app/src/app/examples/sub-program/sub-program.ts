import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { picX } from '../../lib/pic';
import { CallMode, LinkageItems, SubAppService } from './sub-app.service';

@Component({
  selector: 'app-sub-program',
  imports: [ExamplePage, ReactiveFormsModule],
  providers: [SubAppService],
  template: `
    <app-example-page path="sub-program">
      <form class="card" [formGroup]="form">
        <p>
          <code>SubAppService</code> is a component-provided service (a fresh run unit on each
          visit) standing in for the called program: its fields persist between calls like
          WORKING-STORAGE, per-call locals behave like LOCAL-STORAGE, and
          <code>cancel()</code> resets it like <code>CANCEL</code>.
        </p>
        <div class="form-row">
          <label>Value for #1 (X(10)) <input formControlName="item1" maxlength="10" /></label>
          <label>Value for #2 (X(10)) <input formControlName="item2" maxlength="10" /></label>
          <button type="button" (click)="runSequence()">Run main_app sequence</button>
        </div>
        <div class="form-row">
          <button type="button" class="secondary" (click)="call('content')">CALL BY CONTENT</button>
          <button type="button" class="secondary" (click)="call('reference')">
            CALL BY REFERENCE
          </button>
          <button type="button" class="secondary" (click)="cancel()">CANCEL</button>
          <button type="button" class="secondary" (click)="clear()">Clear output</button>
        </div>
        <p class="mono">Main app: {{ group().item1 }}{{ group().item2 }}</p>
      </form>
      <pre class="output" data-testid="sub-program-log">{{
        log().join(
          '
'
        )
      }}</pre>
    </app-example-page>
  `,
})
export class SubProgram {
  private readonly subApp = inject(SubAppService);
  protected readonly form = inject(NonNullableFormBuilder).group({
    item1: ['hello'],
    item2: ['world'],
  });
  protected readonly log = signal<string[]>([]);
  protected readonly group = signal<LinkageItems>({ item1: '', item2: '' });

  private main: LinkageItems = { item1: '', item2: '' };

  call(mode: CallMode, loadForm = true): void {
    if (loadForm) this.acceptItems();
    this.write(
      mode === 'content' ? 'Calling sub program by content:' : 'Calling sub program by reference:',
    );
    this.write(...this.subApp.call(this.main, mode));
    this.displayMessage();
  }

  cancel(): void {
    this.subApp.cancel();
    this.write('Cancelling sub program');
  }

  runSequence(): void {
    this.subApp.cancel();
    this.log.set([]);
    this.acceptItems();
    this.displayMessage();
    this.call('content', false);
    this.write('Second call of sub program should retain WS values.');
    this.call('reference', false);
    this.cancel();
    this.write('Calling sub program. WS values should be reset:');
    this.call('reference', false);
  }

  clear(): void {
    this.log.set([]);
  }

  private acceptItems(): void {
    const { item1, item2 } = this.form.getRawValue();
    this.main = { item1: picX(item1, 10), item2: picX(item2, 10) };
    this.group.set({ ...this.main });
  }

  private displayMessage(): void {
    this.group.set({ ...this.main });
    this.write(
      '',
      '-----------------------------------------------',
      `Main app: ${this.main.item1}${this.main.item2}`,
    );
  }

  private write(...lines: string[]): void {
    this.log.update((log) => [...log, ...lines]);
  }
}
