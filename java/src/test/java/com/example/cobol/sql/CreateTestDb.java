package com.example.cobol.sql;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * Runs sql/create_test_db.sql over JDBC. The script is written for psql: its first two
 * statements (CREATE DATABASE and the \c meta-command) are skipped because the container is
 * started with the cobol_db_example database already created and selected.
 */
final class CreateTestDb {
    private CreateTestDb() {
    }

    static Path script() {
        return com.example.cobol.support.Golden.repoDir("sql").resolve("create_test_db.sql");
    }

    static List<String> statements(Path script) throws IOException {
        StringBuilder sql = new StringBuilder();
        for (String line : Files.readAllLines(script)) {
            String trimmed = line.strip();
            if (trimmed.startsWith("\\") || trimmed.startsWith("--")
                    || trimmed.toUpperCase().startsWith("CREATE DATABASE")) {
                continue;
            }
            sql.append(line).append('\n');
        }
        List<String> statements = new ArrayList<>();
        for (String statement : sql.toString().split(";")) {
            if (!statement.isBlank()) {
                statements.add(statement.strip());
            }
        }
        return statements;
    }

    static void load(Connection connection) throws IOException, SQLException {
        try (Statement statement = connection.createStatement()) {
            for (String sql : statements(script())) {
                statement.execute(sql);
            }
        }
    }
}
