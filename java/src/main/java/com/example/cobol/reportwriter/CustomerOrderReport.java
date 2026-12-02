package com.example.cobol.reportwriter;

import com.example.cobol.common.Pic;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.io.Writer;
import java.util.Arrays;

/**
 * Formatter for the REPORT SECTION of report_test.cbl ({@code rd r-test-report}).
 *
 * <pre>
 * rd  r-test-report page limit 66 heading 1 first detail 6 last detail 42 footing 52.
 * 01  report-header type report heading.   line 1 col 44 "Customer Order Report"
 *                                           line 2 col 100 "PAGE", col 105 pic zz9 page-counter
 * 01  report-line type detail line plus 1. col 4 id 9(6), col 15 name x(20), col 40 major xxx,
 *                                           col 46 courses 99
 * </pre>
 *
 * INITIATE / GENERATE / TERMINATE map to {@link #initiate()}, {@link #generate(StudentRecord)} and
 * {@link #terminate()}. Each page is laid out on a {@value #PAGE_LIMIT}-line canvas and written with
 * trailing spaces removed. As in GnuCOBOL 3.1.2, a page break does not emit a separate first line
 * for the new page: the last line of the previous page also counts as line 1 of the next, so every
 * page after the first contributes {@value #PAGE_LIMIT} - 1 lines to the file.
 */
public final class CustomerOrderReport {
    static final int PAGE_LIMIT = 66;
    static final int HEADING = 1;
    static final int FIRST_DETAIL = 6;
    static final int LAST_DETAIL = 42;
    static final int FOOTING = 52;

    private final Writer out;
    private String[] page;
    private int pageCounter;
    private int lineCounter;
    private boolean firstPage;

    public CustomerOrderReport(Writer out) {
        this.out = out;
    }

    /** INITIATE: page-counter = 1, line-counter = 0; the report heading prints with the first GENERATE. */
    public void initiate() {
        pageCounter = 1;
        lineCounter = 0;
        firstPage = true;
        page = null;
    }

    /** GENERATE report-line. */
    public void generate(StudentRecord record) {
        if (page == null) {
            startPage();
            reportHeading();
        }
        int line = lineCounter < FIRST_DETAIL ? FIRST_DETAIL : lineCounter + 1;
        if (line > LAST_DETAIL) {
            flushPage();
            pageCounter++;
            startPage();
            line = FIRST_DETAIL;
        }
        page[line - 1] = new Line()
                .at(4, Pic.nine(record.studentId(), 6))
                .at(15, record.studentName())
                .at(40, record.major())
                .at(46, Pic.nine(record.numCourses(), 2))
                .toString();
        lineCounter = line;
    }

    /** TERMINATE: completes the current page. */
    public void terminate() {
        if (page == null) {
            startPage();
            reportHeading();
        }
        flushPage();
        try {
            out.flush();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private void reportHeading() {
        page[HEADING - 1] = new Line().at(44, "Customer Order Report").toString();
        page[HEADING] = new Line().at(100, "PAGE").at(105, Pic.zeroSuppressed(pageCounter, 3)).toString();
        lineCounter = HEADING + 1;
    }

    private void startPage() {
        page = new String[PAGE_LIMIT];
        Arrays.fill(page, "");
        lineCounter = 0;
    }

    private void flushPage() {
        try {
            for (int i = firstPage ? 0 : 1; i < PAGE_LIMIT; i++) {
                out.write(page[i].stripTrailing());
                out.write('\n');
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        firstPage = false;
        page = null;
    }

    /** A print line built by placing fields at 1-based columns. */
    private static final class Line {
        private final StringBuilder sb = new StringBuilder();

        Line at(int column, String text) {
            while (sb.length() < column - 1) {
                sb.append(' ');
            }
            sb.setLength(column - 1);
            sb.append(text);
            return this;
        }

        @Override
        public String toString() {
            return sb.toString();
        }
    }
}
