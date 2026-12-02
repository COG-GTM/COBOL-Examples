package com.example.cobol.mergesort;

import com.example.cobol.common.Cobol;
import java.io.IOException;
import java.io.PrintStream;
import java.io.UncheckedIOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Port of merge_sort/merge_sort_test.cbl: writes two customer files, MERGEs them on ascending
 * customer id into merge-output.txt, then SORTs that file on descending contract id into
 * sorted-contract-id.txt, DISPLAYing each result file. All files live in the working directory.
 */
public final class MergeSortExample {
    static final String TEST_FILE_1 = "test-file-1.txt";
    static final String TEST_FILE_2 = "test-file-2.txt";
    static final String MERGED_FILE = "merge-output.txt";
    static final String SORTED_FILE = "sorted-contract-id.txt";

    /** MERGE ... ON ASCENDING KEY f-customer-id. */
    static final Comparator<CustomerRecord> BY_CUSTOMER_ID = Comparator.comparingLong(CustomerRecord::id);
    /** SORT ... ON DESCENDING KEY f-customer-contract-id. */
    static final Comparator<CustomerRecord> BY_CONTRACT_ID_DESC =
            Comparator.comparingLong(CustomerRecord::contractId).reversed();

    private final Path dir;
    private final PrintStream out;

    public MergeSortExample(Path dir, PrintStream out) {
        this.dir = dir;
        this.out = out;
    }

    public static void main(String[] args) {
        new MergeSortExample(Path.of(""), System.out).run();
    }

    public void run() {
        try {
            createTestData();
            mergeAndDisplayFiles();
            sortAndDisplayFile();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        Cobol.display(out, "Done.");
    }

    private void mergeAndDisplayFiles() throws IOException {
        Cobol.display(out, "Merging and sorting files...");
        List<CustomerRecord> merged = merge(BY_CUSTOMER_ID, file(TEST_FILE_1), file(TEST_FILE_2));
        LineSequentialFile.write(file(MERGED_FILE), merged);
        displayFile(file(MERGED_FILE));
    }

    private void sortAndDisplayFile() throws IOException {
        Cobol.display(out, "Sorting merged file on descending contract id....");
        LineSequentialFile.write(file(SORTED_FILE), sort(BY_CONTRACT_ID_DESC, file(MERGED_FILE)));
        displayFile(file(SORTED_FILE));
    }

    /**
     * MERGE USING inputs GIVING output. GnuCOBOL does not require (or check) that the inputs are
     * already in key order: it orders the combined records by the key, keeping input order for equal
     * keys. The same is done here with a stable sort.
     */
    static List<CustomerRecord> merge(Comparator<CustomerRecord> key, Path... inputs) throws IOException {
        List<CustomerRecord> all = new ArrayList<>();
        for (Path input : inputs) {
            all.addAll(LineSequentialFile.read(input));
        }
        all.sort(key);
        return all;
    }

    /** SORT USING input GIVING output (stable for equal keys). */
    static List<CustomerRecord> sort(Comparator<CustomerRecord> key, Path input) throws IOException {
        return merge(key, input);
    }

    private void displayFile(Path file) throws IOException {
        for (CustomerRecord r : LineSequentialFile.read(file)) {
            Cobol.display(out, r.toRecord());
        }
    }

    private void createTestData() throws IOException {
        Cobol.display(out, "Creating test data files...");
        LineSequentialFile.write(file(TEST_FILE_1), List.of(
                new CustomerRecord(1, "last-1", "first-1", 5423, "comment-1"),
                new CustomerRecord(5, "last-5", "first-5", 12323, "comment-5"),
                new CustomerRecord(10, "last-10", "first-10", 653, "comment-10"),
                new CustomerRecord(50, "last-50", "first-50", 5050, "comment-50"),
                new CustomerRecord(25, "last-25", "first-25", 7725, "comment-25"),
                new CustomerRecord(75, "last-75", "first-75", 1175, "comment-75")));
        LineSequentialFile.write(file(TEST_FILE_2), List.of(
                new CustomerRecord(999, "last-999", "first-999", 1610, "comment-99"),
                new CustomerRecord(3, "last-03", "first-03", 3331, "comment-03"),
                new CustomerRecord(30, "last-30", "first-30", 8765, "comment-30"),
                new CustomerRecord(85, "last-85", "first-85", 4567, "comment-85"),
                new CustomerRecord(24, "last-24", "first-24", 247, "comment-24")));
    }

    private Path file(String name) {
        return dir.resolve(name);
    }
}
