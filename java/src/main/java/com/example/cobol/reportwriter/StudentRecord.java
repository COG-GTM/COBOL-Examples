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
 */
public record StudentRecord(long studentId, String studentName, String major, long numCourses) {
    public static final int LENGTH = 31;

    /** The record area before the first successful READ: numeric fields zero, the rest spaces. */
    public static final StudentRecord INITIAL = new StudentRecord(0, "", "", 0);

    public StudentRecord {
        studentId = Pic.truncate(studentId, 6);
        studentName = Pic.x(studentName, 20);
        major = Pic.x(major, 3);
        numCourses = Pic.truncate(numCourses, 2);
    }

    public static StudentRecord parse(String line) {
        String r = Pic.x(line, LENGTH);
        return new StudentRecord(Pic.alphaToNumeric(r.substring(0, 6), 6), r.substring(6, 26),
                r.substring(26, 29), Pic.alphaToNumeric(r.substring(29, 31), 2));
    }
}
