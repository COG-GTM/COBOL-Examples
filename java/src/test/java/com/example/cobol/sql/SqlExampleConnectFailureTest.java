package com.example.cobol.sql;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.common.Cobol;
import com.example.cobol.support.StdoutCapture;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Runs without a database: covers check-sql-state after a failed CONNECT and the script parser. */
class SqlExampleConnectFailureTest {
    @Test
    void failedConnectReportsSqlErrorAndStops() {
        String actual = StdoutCapture.run("1\n", () -> new SqlExample(
                () -> DriverManager.getConnection("jdbc:postgresql://127.0.0.1:1/cobol_db_example", "postgres", ""),
                Cobol.stdin(), System.out).run());
        String expectedStart = " \nCOBOL SQL DB Example Program\n----------------------------\n \n"
                + " \nSQL Error:\nSQLCODE: -0000000001\nSQLSTATE: 08001\nERROR MESSAGE: ";
        assertTrue(actual.startsWith(expectedStart), actual);
        assertTrue(actual.endsWith("\n \n"), actual);
        assertTrue(!actual.contains("1) Display all accounts"), actual);
    }

    @Test
    void connectErrorDoesNotRevealUrl() {
        String url = "jdbc:nosuchdriver://db?password=secret";
        System.setProperty("cobol.db.url", url);
        try {
            SQLException e = org.junit.jupiter.api.Assertions.assertThrows(SQLException.class,
                    () -> SqlExample.configuredConnection().connect());
            assertTrue(!e.getMessage().contains("secret"), e.getMessage());
            assertTrue(e.getMessage().contains("<COBOL_DB_URL>"), e.getMessage());
            assertEquals(null, e.getCause());
        } finally {
            System.clearProperty("cobol.db.url");
        }
    }

    @Test
    void searchTrimKeepsTabs() {
        assertEquals("\t", SqlExample.trimSpaces("  \t  "));
        assertEquals("a b", SqlExample.trimSpaces(" a b "));
    }

    @Test
    void sqlCodeUsesVendorCodeWhenPresent() {
        assertEquals(-1, SqlExample.sqlCode(new SQLException("x", "08001", 0)));
        assertEquals(-911, SqlExample.sqlCode(new SQLException("x", "40001", -911)));
    }

    @Test
    void createTestDbScriptIsSplitIntoTableStatements() throws Exception {
        List<String> statements = CreateTestDb.statements(CreateTestDb.script());
        assertEquals(13, statements.size());
        assertTrue(statements.get(0).startsWith("DROP TABLE IF EXISTS accounts"));
        assertTrue(statements.get(1).startsWith("CREATE TABLE accounts"));
        assertTrue(statements.get(12).contains("'Richard', 'Tester10'"));
    }
}
