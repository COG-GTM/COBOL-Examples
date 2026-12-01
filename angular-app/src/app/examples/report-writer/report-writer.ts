import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ExamplePage } from '../../shared/example-page';
import { picNine } from '../../lib/pic';
import {
  DETAIL_LINES_PER_PAGE,
  paginate,
  parseStudentRecords,
  renderPageText,
} from '../../lib/report';

/** Contents of report_writer/input.txt. */
export const SAMPLE_INPUT = Array.from({ length: 7 }, () => '003345Test Name2          PHY12').join(
  '\n',
);

@Component({
  selector: 'app-report-writer',
  imports: [ExamplePage, ReactiveFormsModule],
  template: `
    <app-example-page path="report-writer">
      <form class="card" [formGroup]="form">
        <label
          >Input records (fixed width: id 9(6), name X(20), major XXX, courses 99)
          <textarea formControlName="input" rows="8" cols="40" spellcheck="false"></textarea>
        </label>
        <p class="muted">
          {{ records().length }} record(s), {{ perPage }} detail lines per page (FIRST DETAIL 6,
          LAST DETAIL 42).
        </p>
      </form>

      @for (page of pages(); track page.pageNumber) {
        <div class="card report-page">
          @if (page.pageNumber === 1) {
            <div class="report-heading">
              <h2>Customer Order Report</h2>
              <span>PAGE {{ page.pageNumber }}</span>
            </div>
          } @else {
            <p class="muted">Page {{ page.pageNumber }} (report heading prints on page 1 only)</p>
          }
          <table class="data">
            <thead>
              <tr>
                <th>Student id</th>
                <th>Name</th>
                <th>Major</th>
                <th>Courses</th>
              </tr>
            </thead>
            <tbody>
              @for (row of page.rows; track $index) {
                <tr>
                  <td class="mono">{{ pad6(row.studentId) }}</td>
                  <td>{{ row.studentName }}</td>
                  <td>{{ row.major }}</td>
                  <td>{{ row.numCourses }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4" class="muted">No detail lines.</td>
                </tr>
              }
            </tbody>
          </table>
          <details>
            <summary>Plain-text page (REPORT SECTION column positions)</summary>
            <pre class="output">{{ pageText(page) }}</pre>
          </details>
        </div>
      }
    </app-example-page>
  `,
  styles: `
    .report-heading {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    textarea {
      width: 100%;
      max-width: 40ch;
    }
  `,
})
export class ReportWriter {
  protected readonly perPage = DETAIL_LINES_PER_PAGE;
  protected readonly pageText = renderPageText;
  protected readonly pad6 = (n: number) => picNine(n, 6);
  protected readonly form = inject(NonNullableFormBuilder).group({ input: [SAMPLE_INPUT] });
  private readonly input = toSignal(this.form.controls.input.valueChanges, {
    initialValue: SAMPLE_INPUT,
  });
  protected readonly records = computed(() => parseStudentRecords(this.input()));
  protected readonly pages = computed(() => paginate(this.records()));
}
