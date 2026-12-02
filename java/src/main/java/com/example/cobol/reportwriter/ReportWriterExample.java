package com.example.cobol.reportwriter;

import com.example.cobol.common.Cobol;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintStream;
import java.io.UncheckedIOException;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Port of report_writer/report_test.cbl: reads input.txt and writes report.txt in the working
 * directory through {@link CustomerOrderReport}.
 */
public final class ReportWriterExample {
    static final String INPUT_FILE = "input.txt";
    static final String REPORT_FILE = "report.txt";

    private final Path dir;
    private final PrintStream out;

    public ReportWriterExample(Path dir, PrintStream out) {
        this.dir = dir;
        this.out = out;
    }

    public static void main(String[] args) {
        new ReportWriterExample(Path.of(""), System.out).run();
    }

    public void run() {
        Cobol.display(out, "Starting test report program.");
        try (BufferedReader input = Files.newBufferedReader(dir.resolve(INPUT_FILE), StandardCharsets.ISO_8859_1);
                Writer reportFile = Files.newBufferedWriter(dir.resolve(REPORT_FILE), StandardCharsets.ISO_8859_1)) {
            Cobol.display(out, "Init test report.");
            CustomerOrderReport report = new CustomerOrderReport(reportFile);
            report.initiate();

            // As in the COBOL loop, GENERATE also runs after the AT END read, so the last record
            // (still in the record area) is printed twice.
            StudentRecord record = StudentRecord.INITIAL;
            boolean eof = false;
            while (!eof) {
                String line = input.readLine();
                if (line == null) {
                    eof = true;
                } else {
                    record = StudentRecord.parse(line);
                }
                Cobol.display(out, "Generate report line.");
                report.generate(record);
            }

            Cobol.display(out, "Terminate report.");
            report.terminate();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        Cobol.display(out, "Done.");
    }
}
