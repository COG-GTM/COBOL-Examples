import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { COBOL_SOURCE_BASE_URL, findExample } from '../examples.registry';

/** Common frame for an example: title, summary, links to the original COBOL source. */
@Component({
  selector: 'app-example-page',
  imports: [RouterLink],
  template: `
    <nav class="crumbs"><a routerLink="/">All examples</a></nav>
    @if (example(); as ex) {
      <h1>{{ ex.title }}</h1>
      <p class="summary">{{ ex.summary }}</p>
      <p class="sources muted">
        Original COBOL:
        @for (src of ex.cobolSources; track src) {
          <a [href]="sourceBaseUrl + src" target="_blank" rel="noopener"
            ><code>{{ src }}</code></a
          >
        }
      </p>
    }
    <ng-content />
  `,
  styles: `
    .crumbs {
      font-size: 0.9rem;
    }
    .summary {
      font-size: 1.05rem;
    }
    .sources a {
      margin-right: 0.75rem;
    }
  `,
})
export class ExamplePage {
  readonly path = input.required<string>();
  protected readonly example = computed(() => findExample(this.path()));
  protected readonly sourceBaseUrl = COBOL_SOURCE_BASE_URL;
}
