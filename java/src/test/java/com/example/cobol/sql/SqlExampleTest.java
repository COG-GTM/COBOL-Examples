package com.example.cobol.sql;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.common.Cobol;
import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@Testcontainers(disabledWithoutDocker = true)
class SqlExampleTest {
    /** stdin behind golden/sql/session.txt (see java/README.md). */
    private static final String SESSION_STDIN = "1\n2\n3\nTester1\nY\nSt, No\nN\n9\n4\n";

    private static final String BANNER = " \nCOBOL SQL DB Example Program\n----------------------------\n \n";

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("cobol_db_example");

    private final List<Connection> opened = new ArrayList<>();

    @BeforeAll
    static void createTestDb() throws Exception {
        try (Connection connection = connect("")) {
            CreateTestDb.load(connection);
            try (Statement statement = connection.createStatement()) {
                statement.execute("CREATE SCHEMA IF NOT EXISTS empty_schema");
            }
        }
    }

    private static Connection connect(String searchPath) throws SQLException {
        Connection connection = DriverManager.getConnection(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword());
        if (!searchPath.isEmpty()) {
            try (Statement statement = connection.createStatement()) {
                statement.execute("SET search_path TO " + searchPath);
            }
        }
        return connection;
    }

    private String runSession(String stdin, String searchPath) {
        return StdoutCapture.run(stdin, () -> new SqlExample(() -> {
            Connection connection = connect(searchPath);
            opened.add(connection);
            return connection;
        }, Cobol.stdin(), System.out).run());
    }

    @Test
    void sessionMatchesGolden() throws SQLException {
        assertEquals(Golden.read("sql", "session.txt"), runSession(SESSION_STDIN, ""));
        assertTrue(opened.get(0).isClosed(), "CONNECT RESET closes the connection");
    }

    @Test
    void queryWithoutMatchesShowsEmptyTable() {
        String actual = runSession("3\nnobody\nN\n4\n", "");
        assertTrue(actual.contains("Search value: %nobody%" + " ".repeat(42) + "\nLength: +00008\n \nACCOUNTS:\n \n"
                + " ID   | First    | Last     | Phone      | Address                | Enabled \n"
                + "------|----------|----------|------------|------------------------|---------\n \n"
                + "Search again? (Y/[N])  \n1) Display all accounts"), actual);
        assertTrue(actual.endsWith("Selection: Disconnected.\n \n"), actual);
    }

    @Test
    void endOfInputDisconnects() {
        String actual = runSession("", "");
        assertTrue(actual.endsWith("4) Exit\nSelection: Disconnected.\n \n"), actual);
    }

    @Test
    void sqlErrorIsReportedAndConnectionReset() throws SQLException {
        String actual = runSession("1\n", "empty_schema");
        String expectedStart = BANNER + " \n1) Display all accounts\n2) Display disabled accounts\n3) Query accounts\n"
                + "4) Exit\nSelection:  \nSQL Error:\nSQLCODE: -0000000001\nSQLSTATE: 42P01\n"
                + "ERROR MESSAGE: ERROR: relation \"accounts\" does not exist";
        assertTrue(actual.startsWith(expectedStart), actual);
        assertTrue(actual.endsWith("\n \n"), actual);
        assertTrue(opened.get(0).isClosed(), "check-sql-state disconnects after an error");
    }

    @Test
    void scriptCreatesElevenAccounts() throws Exception {
        try (Connection connection = connect("");
                Statement statement = connection.createStatement();
                var rows = statement.executeQuery("SELECT COUNT(*) FROM accounts")) {
            rows.next();
            assertEquals(11, rows.getInt(1));
        }
    }
}
