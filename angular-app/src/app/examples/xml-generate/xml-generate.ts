import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { byteLength, xmlGenerate } from '../../lib/generate';
import { DEFAULT_WS_RECORD, toWsRecord } from '../record-form';

const DEFAULTS = {
  ...DEFAULT_WS_RECORD,
  xmlDeclaration: true,
  flagAsAttribute: true,
  suppressWhenSpaces: true,
};

@Component({
  selector: 'app-xml-generate',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="xml-generate">
      <form class="card" [formGroup]="form">
        <div class="form-row">
          <label>ws-record-name (X(10)) <input formControlName="name" maxlength="10" /></label>
          <label>ws-record-value (X(10)) <input formControlName="value" maxlength="10" /></label>
          <label>ws-record-blank (X(10)) <input formControlName="blank" maxlength="10" /></label>
          <label class="inline"
            ><input type="checkbox" formControlName="enabled" /> ws-record-flag-enabled</label
          >
        </div>
        <div class="form-row">
          <label class="inline"
            ><input type="checkbox" formControlName="xmlDeclaration" /> WITH XML-DECLARATION</label
          >
          <label class="inline"
            ><input type="checkbox" formControlName="flagAsAttribute" /> TYPE OF ws-record-flag IS
            ATTRIBUTE</label
          >
          <label class="inline"
            ><input type="checkbox" formControlName="suppressWhenSpaces" /> SUPPRESS WHEN
            SPACES</label
          >
        </div>
      </form>
      <div class="card">
        <p class="ok">XML document successfully generated.</p>
        <pre class="output" data-testid="xml-output">{{ xml() }}</pre>
        <p>XML output character count (COUNT IN, UTF-8 bytes): {{ byteLength(xml()) }}</p>
      </div>
    </app-example-page>
  `,
})
export class XmlGenerate {
  protected readonly byteLength = byteLength;
  protected readonly form = inject(NonNullableFormBuilder).group({ ...DEFAULTS });
  private readonly values = toSignal(this.form.valueChanges, { initialValue: DEFAULTS });
  protected readonly xml = computed(() => {
    const v = { ...DEFAULTS, ...this.values() };
    return xmlGenerate(toWsRecord(v, v.flagAsAttribute), {
      xmlDeclaration: v.xmlDeclaration,
      suppressWhenSpaces: v.suppressWhenSpaces,
    });
  });
}
