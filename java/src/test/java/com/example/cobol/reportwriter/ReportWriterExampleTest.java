package com.example.cobol.reportwriter;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import java.io.IOException;
import java.io.InputStream;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ReportWriterExampleTest {

    @TempDir
    Path dir;

    @Test
    void matchesGnuCobolStdoutAndReport() throws IOException {
        Files.copy(Golden.repoDir("report_writer").resolve("input.txt"), dir.resolve("input.txt"));

        String stdout = StdoutCapture.run(() -> new ReportWriterExample(dir, System.out).run());

        assertEquals(Golden.read("reportwriter", "stdout.txt"), stdout);
        assertEquals(Golden.read("reportwriter", "report.txt"), read(dir.resolve("report.txt")));
    }

    /** 40 records + the repeated last one overflow onto a second page (expected files from GnuCOBOL 3.1.2). */
    @Test
    void pageOverflowMatchesGnuCobol() throws IOException {
        Files.writeString(dir.resolve("input.txt"), resource("input.txt"), StandardCharsets.ISO_8859_1);

        String stdout = StdoutCapture.run(() -> new ReportWriterExample(dir, System.out).run());

        assertEquals(resource("stdout.txt"), stdout);
        assertEquals(resource("report.txt"), read(dir.resolve("report.txt")));
    }

    @Test
    void emptyInputPrintsOneInitialRecord() {
        StringWriter out = new StringWriter();
        CustomerOrderReport report = new CustomerOrderReport(out);
        report.initiate();
        report.generate(StudentRecord.INITIAL);
        report.terminate();

        List<String> lines = out.toString().lines().toList();
        assertEquals(CustomerOrderReport.PAGE_LIMIT, lines.size());
        assertEquals("   000000                                    00", lines.get(5));
    }

    private static String read(Path file) throws IOException {
        return Files.readString(file, StandardCharsets.ISO_8859_1);
    }

    private static String resource(String name) throws IOException {
        try (InputStream in = ReportWriterExampleTest.class.getResourceAsStream("overflow/" + name)) {
            return new String(in.readAllBytes(), StandardCharsets.ISO_8859_1);
        }
    }
}
