package com.example.cobol.reportwriter;

import com.example.cobol.common.Pic;

/**
 * f-test-record of input.txt (31 bytes, line sequential).
 *
 * <pre>
 * f-test-student-id    pic 9(6)
 * f-test-student-name  pic x(20)
 * f-test-major         pic xxx
 * f-test-num-courses   pic 99
 * </pre>
 *
 * The numeric fields hold their display digits as read. The report MOVEs them to items with the
 * same picture, which GnuCOBOL does byte by byte: a space becomes {@code 0} and any other character is
 * kept, so a short line {@code ...PHY3} prints {@code 30} as the course count.
 */
public record StudentRecord(String studentId, String studentName, String major, String numCourses) {
    public static final int LENGTH = 31;

    /** The record area before the first successful READ: numeric fields zero, the rest spaces. */
    public static final StudentRecord INITIAL = new StudentRecord("", "", "", "");

    public StudentRecord {
        studentId = digits(studentId, 6);
        studentName = Pic.x(studentName, 20);
        major = Pic.x(major, 3);
        numCourses = digits(numCourses, 2);
    }

    /** READ of a line sequential record: a short line is padded with spaces to the record length. */
    public static StudentRecord parse(String line) {
        String r = Pic.x(line, LENGTH);
        return new StudentRecord(r.substring(0, 6), r.substring(6, 26), r.substring(26, 29), r.substring(29, 31));
    }

    private static String digits(String value, int length) {
        return Pic.x(value, length).replace(' ', '0');
    }
}
