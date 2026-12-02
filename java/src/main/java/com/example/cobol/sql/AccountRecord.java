package com.example.cobol.sql;

import com.example.cobol.common.Pic;
import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * ws-sql-account-record / ws-account-record: one ACCOUNTS row held in the PIC sizes of the
 * COBOL host variables (FETCH INTO truncates or pads each column to its PIC X(n)).
 */
public record AccountRecord(String id, String firstName, String lastName, String phone, String address,
        String isEnabled, String createDt, String modDt) {

    /** FETCH cursor INTO :ws-sql-account-id, ... :ws-sql-account-mod-dt. */
    public static AccountRecord fetch(ResultSet row) throws SQLException {
        return new AccountRecord(
                Pic.nine(row.getLong(1), 5),
                Pic.x(row.getString(2), 8),
                Pic.x(row.getString(3), 8),
                Pic.x(row.getString(4), 10),
                Pic.x(row.getString(5), 22),
                Pic.x(row.getString(6), 1),
                Pic.x(row.getString(7), 20),
                Pic.x(row.getString(8), 20));
    }

    /** 88 ws-account-enabled VALUE 'Y'. */
    public boolean enabled() {
        return "Y".equals(isEnabled);
    }

    /** One line of display-account-results. */
    public String displayLine() {
        return id + " | " + firstName + " | " + lastName + " | " + phone + " | " + address + " | " + isEnabled;
    }
}
