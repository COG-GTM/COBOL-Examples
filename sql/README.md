## SQL Example Program

This example program demonstrates how to use the esqlOC precompiler to create a GnuCOBOL application that 
can connect and query a PostgreSQL database. 



**Files included:**
* ```create_test_db.sql``` - SQL script to create the database and test data.
* ```generated_sql-ex.cbl``` - Example of what the ```sql_example.cbl``` file looks like after it goes through the esqlOC precompiler. This is the file that gets compiled by ```cobc```.
* ```sql_example.cbl``` - The example program that gets sent to the precompiler.




**Prerequisites:**
* PostgreSQL database instance
* esqlOC Precompiler:  https://sourceforge.net/p/gnucobol/contrib/HEAD/tree/trunk/esql/
* unixODBC - http://www.unixodbc.org/
* PostgreSQL Database - https://www.postgresql.org/
* odbc-postgresql - Postgres ODBC driver





**How to build**
* Run the ```create_test_db.sql``` on your testing PostgreSQL instance. 
* Precompile the ```sql_example.cbl``` source file using: ```esqlOC -static -o generated_sql_ex.cbl sql_example.cbl```
* Compile the generated source file with the GnuCOBOL compiler: ```cobc -x -static -locsql generated_sql_ex.cbl```
* This will create the test program executable ```generated_sql_ex``` 



**Notes regarding querying with variable-length variables:**

I haven't seen this mentioned in other documents, so I figure it might be helpful to put this information here regarding 
the use of variable length variables in a WHERE clause either using the equals sign or the LIKE operator. 


Variables in the WHERE clause require that the string length 
is supplied otherwise with a regular 'PIC X(n)' it will 
include the blank space in any '=' or 'LIKE' operation and 
most likely not match any records. Using the below variable
declaration ensures that the correct length is passed for the
text supplied. 

```
       01  ws-search-value.
           05  ws-search-value-len              pic S9(4) comp-5.
           05  ws-search-value-text             pic x(50).
```

More info can be found at this link under the 'Variable-length
Character Strings' section. Note: level 49 variables are not
supported so a regular '05' seems to work instead.
https://www.microfocus.com/documentation/net-express/nx30books/dbdtyp.htm

Please also see the comments and code in the ```sql_example.cbl``` source file as this is demonstrated in the 
account querying functionality of the test program.


## Java equivalent

Java port in [`java/`](../java): package `com.example.cobol.sql`. The embedded `EXEC SQL` statements
become JDBC calls (PostgreSQL JDBC driver), so no esqlOC, unixODBC or ODBC driver is needed.

| Class | Purpose |
|---|---|
| `SqlExample` | Port of `sql_example.cbl`: menu loop, the three cursors, `check-sql-state` |
| `SqlExample.Cursor` | `DECLARE ... CURSOR` over a `PreparedStatement` with `open` / `fetch` / `close` |
| `AccountRecord` | `ws-sql-account-record` / `ws-account-record`: one row in the PIC sizes of the host variables |

Run it against a database prepared with `create_test_db.sql`. PostgreSQL rejects the script's first
statement (`CREATE DATABASE IF NOT EXISTS`), so create the database first; psql reports that one error
and runs the rest of the script (`ON_ERROR_STOP=0` overrides a `.psqlrc` that stops on errors):

```
createdb -U postgres cobol_db_example
psql -U postgres -d cobol_db_example -v ON_ERROR_STOP=0 -f sql/create_test_db.sql
```

In bash or zsh (POSIX `sh` has no `read -s`); the subshell keeps the password out of your shell afterwards:

```
cd java
(printf 'Password: ' && IFS= read -rs COBOL_DB_PASSWORD && echo && export COBOL_DB_PASSWORD &&
  mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.sql.SqlExample)
```

Connection settings come from system properties or environment variables, replacing
`ws-db-connection-string`: `cobol.db.url` / `COBOL_DB_URL` (default
`jdbc:postgresql://localhost:5432/cobol_db_example`), `cobol.db.user` / `COBOL_DB_USER` (default
`postgres`), and `COBOL_DB_PASSWORD` only (default empty).

Tests: `SqlExampleTest` starts PostgreSQL 16 with Testcontainers (skipped without Docker), loads
`create_test_db.sql` and compares a full session with `java/src/test/resources/golden/sql/session.txt`
byte for byte, using the stdin `1, 2, 3, Tester1, Y, St, No, N, 9, 4`. It also covers an empty search, end
of input and a SQL error. `SqlExampleConnectFailureTest` covers a failed `CONNECT` without Docker.

| COBOL / ESQL | Java |
|---|---|
| `CONNECT TO :ws-db-connection-string` | `SqlExample.ConnectionFactory.connect()` (`DriverManager.getConnection`) |
| `CONNECT RESET` | `Connection.close()` |
| `DECLARE ACCOUNT-ALL-CUR / -DISABLED-CUR / -QUERY-CUR CURSOR FOR SELECT ...` | `Cursor` built from `ACCOUNT_ALL_SQL`, `ACCOUNT_DISABLED_SQL`, `ACCOUNT_QUERY_SQL` |
| `OPEN cur` | `Cursor.open(hostVariables...)` (`executeQuery`) |
| `FETCH cur INTO :ws-sql-account-id, ...` | `Cursor.fetch()` (`ResultSet.next` + `AccountRecord.fetch`) |
| `SQLCODE = 100` / `SQL-NODATA` | `fetch()` returns `null` |
| `CLOSE cur` | `Cursor.close()` (`ResultSet.close`) |
| Host variables `pic 9(5)` / `pic x(n)` | `Pic.nine(id, 5)` / `Pic.x(column, n)` (phone `15555550100` is truncated to `1555555010` as in COBOL) |
| `ws-search-value` (length + text) in `LIKE :ws-search-value` | `'%' + trim + '%'` padded to 50, `stored-char-length` = `stripTrailing().length()`, bound as the first `len` characters |
| `ws-account-record occurs 0 to 100 depending on ws-num-accounts` | `List<AccountRecord>` |
| `check-sql-state` (`SQLCODE`, `SQLSTATE`, `SQLERRMC(1:SQLERRML)`) | `SQLException`: `getErrorCode()`, `getSQLState()`, `getMessage()` (max 486 characters) |
| `stop run` inside `check-sql-state` | internal `StopRun` exception that ends `run()` |
| `accept ws-menu-choice` (`pic x`) / `function upper-case` | first character of the line / `toUpperCase` |

Behaviour differences:

* `SQLCODE` is the JDBC vendor error code, or -1 when the driver reports none (the PostgreSQL JDBC driver
  always reports 0); the ODBC driver used by esqlOC reports its own native codes. `SQLSTATE` and the
  message come from PostgreSQL, so they follow the server rather than psqlODBC.
* At end of input the menu loop disconnects and ends instead of looping on an empty selection.
* The result list is not limited to 100 rows.
* The connection password is not hard-coded; it is read only from `COBOL_DB_PASSWORD`. There is no
  system property for it, because other local users can see `-D` options in the process arguments.
  Keep the password out of `COBOL_DB_URL` / `-Dcobol.db.url` too: process arguments are visible, and the
  PostgreSQL driver can log the full URL (for some malformed URLs, or at `FINE` level).
* `create_test_db.sql` starts with `CREATE DATABASE IF NOT EXISTS`, which PostgreSQL does not accept,
  and the psql `\c` command. The tests create `cobol_db_example` through Testcontainers and run the rest
  of the script over JDBC.
