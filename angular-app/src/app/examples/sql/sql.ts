import { Component } from '@angular/core';
import { ExamplePage } from '../../shared/example-page';

@Component({
  selector: 'app-sql',
  imports: [ExamplePage],
  template: `
    <app-example-page path="sql">
      <div class="card">
        <h2>Not ported: requires a backend</h2>
        <p>
          <code>sql_example.cbl</code> uses embedded SQL (precompiled with esqlOC) to connect to a
          PostgreSQL database over ODBC, declares cursors over the <code>accounts</code> table and
          offers a menu to list all accounts, list disabled accounts, or search by last name.
        </p>
        <p>
          A browser application cannot open an ODBC or PostgreSQL connection directly, and this
          rewrite intentionally does not invent a database layer or fake data. Porting it would need
          a real backend API (for example a small REST service in front of PostgreSQL) that this
          Angular app could call with <code>HttpClient</code>.
        </p>
        <p>
          To run the original, follow <code>sql/README.md</code>: create the database with
          <code>create_test_db.sql</code>, precompile with esqlOC and compile with
          <code>cobc -locsql</code>.
        </p>
      </div>
    </app-example-page>
  `,
})
export class Sql {}
