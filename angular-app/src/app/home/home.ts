import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EXAMPLES, ExampleCategory, ExampleInfo } from '../examples.registry';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <h1>COBOL Examples</h1>
    <p>
      Each GnuCOBOL example program in this repository, rewritten as an Angular page. The original
      sources are kept alongside for reference.
    </p>
    @for (group of groups; track group.category) {
      <section>
        <h2>{{ group.category }}</h2>
        <ul class="example-list">
          @for (example of group.examples; track example.path) {
            <li class="card">
              <a [routerLink]="['/', example.path]" class="example-link">{{ example.title }}</a>
              <p>{{ example.summary }}</p>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    .example-list {
      list-style: none;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 0.75rem;
    }
    .example-list li {
      margin: 0;
    }
    .example-link {
      font-weight: 600;
      font-size: 1.05rem;
    }
    .example-list p {
      margin: 0.4rem 0 0;
      color: var(--muted);
    }
  `,
})
export class Home {
  protected readonly groups = groupByCategory(EXAMPLES);
}

function groupByCategory(examples: readonly ExampleInfo[]) {
  const groups = new Map<ExampleCategory, ExampleInfo[]>();
  for (const example of examples) {
    groups.set(example.category, [...(groups.get(example.category) ?? []), example]);
  }
  return [...groups].map(([category, items]) => ({ category, examples: items }));
}
