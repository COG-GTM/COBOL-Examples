package com.example.cobol.mergesort;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/** ORGANIZATION IS LINE SEQUENTIAL file of {@link CustomerRecord}s, as GnuCOBOL reads and writes it. */
final class LineSequentialFile {
    private LineSequentialFile() {
    }

    /** OPEN OUTPUT + WRITE: one line per record, trailing spaces removed, LF terminated. */
    static void write(Path file, List<CustomerRecord> records) throws IOException {
        StringBuilder sb = new StringBuilder();
        for (CustomerRecord r : records) {
            sb.append(r.toRecord().stripTrailing()).append('\n');
        }
        Files.writeString(file, sb, StandardCharsets.ISO_8859_1);
    }

    /** OPEN INPUT + READ until AT END. */
    static List<CustomerRecord> read(Path file) throws IOException {
        List<CustomerRecord> records = new ArrayList<>();
        for (String line : Files.readAllLines(file, StandardCharsets.ISO_8859_1)) {
            records.add(CustomerRecord.parse(line));
        }
        return records;
    }
}
