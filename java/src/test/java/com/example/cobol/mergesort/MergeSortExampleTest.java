package com.example.cobol.mergesort;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class MergeSortExampleTest {

    @TempDir
    Path dir;

    @Test
    void matchesGnuCobolStdoutAndFiles() throws Exception {
        String stdout = StdoutCapture.run(() -> new MergeSortExample(dir, System.out).run());

        assertEquals(Golden.read("mergesort", "stdout.txt"), stdout);
        for (String file : List.of(MergeSortExample.TEST_FILE_1, MergeSortExample.TEST_FILE_2,
                MergeSortExample.MERGED_FILE, MergeSortExample.SORTED_FILE)) {
            assertEquals(Golden.read("mergesort", file), Files.readString(dir.resolve(file), StandardCharsets.ISO_8859_1),
                    file);
        }
        assertFalse(Files.exists(dir.resolve("work-temp.txt")));
    }

    @Test
    void recordRoundTripsThroughLineSequentialFile() throws Exception {
        CustomerRecord r = new CustomerRecord(7, "last", "first", 42, "note");
        Path file = dir.resolve("r.txt");
        LineSequentialFile.write(file, List.of(r));

        assertEquals(r.toRecord().stripTrailing() + "\n", Files.readString(file));
        assertEquals(List.of(r), LineSequentialFile.read(file));
        assertEquals(CustomerRecord.LENGTH, r.toRecord().length());
    }

    @Test
    void sortIsStableForEqualKeys() throws Exception {
        Path file = dir.resolve("in.txt");
        LineSequentialFile.write(file, List.of(
                new CustomerRecord(1, "a", "", 10, ""),
                new CustomerRecord(2, "b", "", 20, ""),
                new CustomerRecord(3, "c", "", 10, "")));

        List<Long> ids = MergeSortExample.sort(MergeSortExample.BY_CONTRACT_ID_DESC, file).stream()
                .map(CustomerRecord::id).toList();
        assertEquals(List.of(2L, 1L, 3L), ids);
    }
}
