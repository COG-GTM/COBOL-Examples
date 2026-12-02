package com.example.cobol.mergesort;

import com.example.cobol.common.Pic;

/**
 * The 135-byte customer record shared by every FD/SD in merge_sort_test.cbl.
 *
 * <pre>
 * f-customer-id           pic 9(5)
 * f-customer-last-name    pic x(50)
 * f-customer-first-name   pic x(50)
 * f-customer-contract-id  pic 9(5)
 * f-customer-comment      pic x(25)
 * </pre>
 */
public record CustomerRecord(long id, String lastName, String firstName, long contractId, String comment) {
    public static final int LENGTH = 135;

    public CustomerRecord {
        id = Pic.truncate(id, 5);
        lastName = Pic.x(lastName, 50);
        firstName = Pic.x(firstName, 50);
        contractId = Pic.truncate(contractId, 5);
        comment = Pic.x(comment, 25);
    }

    /** The record area as DISPLAYed: all 135 characters. */
    public String toRecord() {
        return Pic.nine(id, 5) + lastName + firstName + Pic.nine(contractId, 5) + comment;
    }

    /** READ of a line sequential record: a short line is padded with spaces to the record length. */
    public static CustomerRecord parse(String line) {
        String r = Pic.x(line, LENGTH);
        return new CustomerRecord(Pic.alphaToNumeric(r.substring(0, 5), 5), r.substring(5, 55),
                r.substring(55, 105), Pic.alphaToNumeric(r.substring(105, 110), 5), r.substring(110, 135));
    }
}
