package com.example.cobol.sql;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintStream;
import java.io.UncheckedIOException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/**
 * Port of sql/sql_example.cbl: the embedded EXEC SQL statements become JDBC calls.
 *
 * <ul>
 *   <li>CONNECT TO :conn-string / CONNECT RESET: {@link ConnectionFactory#connect()} / {@link Connection#close()}</li>
 *   <li>DECLARE cur CURSOR FOR SELECT ...: a {@link Cursor} over a {@link PreparedStatement}</li>
 *   <li>OPEN / FETCH ... INTO / CLOSE: {@link Cursor#open}, {@link Cursor#fetch}, {@link Cursor#close}</li>
 *   <li>check-sql-state (SQLCODE, SQLSTATE, SQLERRMC): {@link SQLException} handling</li>
 * </ul>
 */
public final class SqlExample {
    static final String SELECT_ACCOUNTS = "SELECT ID, FIRST_NAME, LAST_NAME, PHONE, "
            + "ADDRESS, IS_ENABLED, CREATE_DT, MOD_DT FROM ACCOUNTS ";
    static final String ACCOUNT_ALL_SQL = SELECT_ACCOUNTS + "ORDER BY ID";
    static final String ACCOUNT_DISABLED_SQL = SELECT_ACCOUNTS + "WHERE IS_ENABLED = 'N' ORDER BY ID";
    static final String ACCOUNT_QUERY_SQL = SELECT_ACCOUNTS + "WHERE FIRST_NAME LIKE ? OR LAST_NAME LIKE ? "
            + "OR PHONE LIKE ? OR ADDRESS LIKE ? ORDER BY ID";

    /** Length of SQLERRMC. */
    static final int SQLERRMC_LENGTH = 486;

    /** Replaces the ODBC connection string in ws-db-connection-string. */
    @FunctionalInterface
    public interface ConnectionFactory {
        Connection connect() throws SQLException;
    }

    /** Connection settings: system property or environment variable, then the COBOL defaults. */
    public static ConnectionFactory configuredConnection() {
        String url = setting("cobol.db.url", "COBOL_DB_URL", "jdbc:postgresql://localhost:5432/cobol_db_example");
        String user = setting("cobol.db.user", "COBOL_DB_USER", "postgres");
        // Environment only: a -D property would leave the password in the process arguments.
        String password = Objects.requireNonNullElse(System.getenv("COBOL_DB_PASSWORD"), "");
        return () -> {
            try {
                return DriverManager.getConnection(url, user, password);
            } catch (SQLException e) {
                throw redactUrl(e, url);
            }
        };
    }

    /** The URL may embed a password, so keep it out of the reported SQLERRMC. */
    static SQLException redactUrl(SQLException e, String url) {
        String message = e.getMessage();
        if (message == null || url.isEmpty() || !message.contains(url)) {
            return e;
        }
        return new SQLException(message.replace(url, "<COBOL_DB_URL>"), e.getSQLState(), e.getErrorCode());
    }

    private static String setting(String property, String env, String fallback) {
        String value = System.getProperty(property);
        if (value == null) {
            value = System.getenv(env);
        }
        return value == null ? fallback : value;
    }

    /** STOP RUN issued by check-sql-state. */
    private static final class StopRun extends RuntimeException {
        private static final long serialVersionUID = 1L;

        StopRun() {
            super(null, null, false, false);
        }
    }

    @FunctionalInterface
    private interface SqlStatement<T> {
        T execute() throws SQLException;
    }

    /** DECLARE name CURSOR FOR select: OPEN executes the query, FETCH reads one row, CLOSE releases it. */
    final class Cursor {
        private final PreparedStatement statement;
        private ResultSet rows;

        Cursor(String sql) throws SQLException {
            statement = connection.prepareStatement(sql);
        }

        void open(String... hostVariables) throws SQLException {
            for (int i = 0; i < hostVariables.length; i++) {
                statement.setString(i + 1, hostVariables[i]);
            }
            rows = statement.executeQuery();
        }

        /** Returns the fetched row, or null for SQLCODE 100 / SQL-NODATA. */
        AccountRecord fetch() throws SQLException {
            return rows.next() ? AccountRecord.fetch(rows) : null;
        }

        void close() throws SQLException {
            rows.close();
            rows = null;
        }
    }

    private final ConnectionFactory connectionFactory;
    private final BufferedReader in;
    private final PrintStream out;

    private Connection connection;
    private Cursor accountAllCur;
    private Cursor accountDisabledCur;
    private Cursor accountQueryCur;
    private final List<AccountRecord> accounts = new ArrayList<>();
    private boolean inputExhausted;

    public SqlExample(ConnectionFactory connectionFactory, BufferedReader in, PrintStream out) {
        this.connectionFactory = connectionFactory;
        this.in = in;
        this.out = out;
    }

    public static void main(String[] args) {
        new SqlExample(configuredConnection(), Cobol.stdin(), System.out).run();
    }

    public void run() {
        try {
            mainProcedure();
        } catch (StopRun stop) {
            // check-sql-state already reported the error and disconnected.
        } finally {
            if (connection != null) {
                connectReset();
            }
        }
    }

    private void mainProcedure() {
        Cobol.display(out, " ");
        Cobol.display(out, "COBOL SQL DB Example Program");
        Cobol.display(out, "----------------------------");
        Cobol.display(out, " ");

        connection = sql(connectionFactory::connect);

        accountAllCur = sql(() -> new Cursor(ACCOUNT_ALL_SQL));
        accountDisabledCur = sql(() -> new Cursor(ACCOUNT_DISABLED_SQL));
        accountQueryCur = sql(() -> new Cursor(ACCOUNT_QUERY_SQL));

        menu:
        while (true) {
            Cobol.display(out, " ");
            Cobol.display(out, "1) Display all accounts");
            Cobol.display(out, "2) Display disabled accounts");
            Cobol.display(out, "3) Query accounts");
            Cobol.display(out, "4) Exit");
            Cobol.displayNoAdvancing(out, "Selection: ");
            String menuChoice = acceptPicX(1);
            if (inputExhausted) {
                break;
            }

            switch (menuChoice) {
                case "1" -> fetchAll(accountAllCur);
                case "2" -> fetchAll(accountDisabledCur);
                case "3" -> queryAccounts();
                case "4" -> {
                    break menu;
                }
                default -> Cobol.display(out, "Please make a selection between 1-4");
            }
        }

        connectReset();
        Cobol.display(out, "Disconnected.");
        Cobol.display(out, " ");
    }

    /** display-all-accounts / display-disabled-accounts: OPEN, FETCH until no data, CLOSE, display. */
    private void fetchAll(Cursor cursor, String... hostVariables) {
        sql(() -> {
            cursor.open(hostVariables);
            return null;
        });
        accounts.clear();
        AccountRecord row;
        while ((row = sql(cursor::fetch)) != null) {
            accounts.add(row);
        }
        sql(() -> {
            cursor.close();
            return null;
        });
        displayAccountResults();
    }

    /** query-accounts: LIKE search on a variable-length host variable ('%' + trimmed input + '%'). */
    private void queryAccounts() {
        boolean searchAgain = true;
        while (searchAgain) {
            Cobol.display(out, " ");
            Cobol.displayNoAdvancing(out, "Enter search value: ");
            String searchString = acceptPicX(48);

            String searchValueText = Pic.x("%" + trimSpaces(searchString) + "%", 50);
            int searchValueLen = searchValueText.replaceFirst(" +\\z", "").length();

            Cobol.display(out, "Search value: ", searchValueText);
            Cobol.display(out, "Length: ", Pic.signed(searchValueLen, 5));

            String searchValue = searchValueText.substring(0, searchValueLen);
            fetchAll(accountQueryCur, searchValue, searchValue, searchValue, searchValue);

            Cobol.display(out, " ");
            Cobol.displayNoAdvancing(out, "Search again? (Y/[N]) ");
            searchAgain = acceptPicX(1).toUpperCase(Locale.ROOT).equals("Y");
        }
    }

    /** FUNCTION TRIM: removes leading and trailing spaces only, keeping tabs. */
    static String trimSpaces(String value) {
        return value.replaceFirst("^ +", "").replaceFirst(" +\\z", "");
    }

    /** display-account-results. */
    private void displayAccountResults() {
        Cobol.display(out, " ");
        Cobol.display(out, "ACCOUNTS:");
        Cobol.display(out, " ");
        Cobol.display(out, " ID   | First    | Last     | Phone      |", " Address                | Enabled ");
        Cobol.display(out, "------|----------|----------|------------|", "------------------------|---------");
        for (AccountRecord account : accounts) {
            Cobol.display(out, account.displayLine());
        }
    }

    /** Runs one EXEC SQL statement followed by check-sql-state. */
    private <T> T sql(SqlStatement<T> statement) {
        try {
            return statement.execute();
        } catch (SQLException e) {
            checkSqlState(e);
            throw new StopRun();
        }
    }

    /** check-sql-state for a failed statement: report SQLCODE/SQLSTATE/message, disconnect, STOP RUN. */
    private void checkSqlState(SQLException e) {
        Cobol.display(out, " ");
        Cobol.display(out, "SQL Error:");
        Cobol.display(out, "SQLCODE: ", Pic.signed(sqlCode(e), 10));
        Cobol.display(out, "SQLSTATE: ", Pic.x(e.getSQLState(), 5));
        String message = e.getMessage();
        if (message != null && !message.isEmpty()) {
            Cobol.display(out, "ERROR MESSAGE: ",
                    message.substring(0, Math.min(message.length(), SQLERRMC_LENGTH)));
        }
        Cobol.display(out, " ");
        if (connection != null) {
            connectReset();
        }
    }

    /** SQLCODE: the driver's vendor code, or -1 when it reports none (PostgreSQL JDBC always reports 0). */
    static int sqlCode(SQLException e) {
        return e.getErrorCode() != 0 ? e.getErrorCode() : -1;
    }

    /** EXEC SQL CONNECT RESET. */
    private void connectReset() {
        try {
            connection.close();
        } catch (SQLException e) {
            // CONNECT RESET status is not checked in the COBOL program.
        }
        connection = null;
    }

    /** ACCEPT into a PIC X(n) item. End of input yields spaces and ends the menu loop. */
    private String acceptPicX(int length) {
        String line;
        try {
            line = in.readLine();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        if (line == null) {
            inputExhausted = true;
            line = "";
        }
        return Pic.x(line, length);
    }
}
