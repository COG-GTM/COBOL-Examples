package com.example.cobol.search;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import java.io.BufferedReader;
import java.io.PrintStream;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.function.Predicate;

/** Port of search/search.cbl (program-id search-example). */
public final class SearchExample {
    static final List<Item> ITEM_TABLE = List.of(
            new Item(1, 101, 500, "test item 1", "2021/01/01"),
            new Item(2, 102, 499, "test item 2", "2021/02/02"),
            new Item(3, 103, 498, "test item 3", "2021/03/03"));

    static final List<NoKeyItem> NO_KEY_ITEM_TABLE = List.of(
            new NoKeyItem(2, "Value of id 2."),
            new NoKeyItem(3, "Value of id 3."),
            new NoKeyItem(1, "Value of id 1."));

    private static final String RULE = "==================================================";

    private SearchExample() {
    }

    public static void main(String[] args) {
        run(Cobol.stdin(), System.out);
    }

    static void run(BufferedReader in, PrintStream out) {
        Cobol.display(out, " ");
        Cobol.display(out, RULE);
        Cobol.display(out, "Searching keyed table using binary search.");
        Cobol.displayNoAdvancing(out, "Enter id-1 to search for: ");
        int id1 = acceptId(in);

        searchAll(ITEM_TABLE, Comparator.comparingInt(Item::id1), new Item(id1, 0, 0, "", ""))
                .ifPresentOrElse(item -> displayFoundItem(out, item),
                        () -> Cobol.display(out, "Item not found."));

        Cobol.display(out, " ");
        Cobol.display(out, RULE);
        Cobol.display(out, "Searching again with all required ids matching.");
        Cobol.displayNoAdvancing(out, "Enter id-1 to search for: ");
        id1 = acceptId(in);
        Cobol.displayNoAdvancing(out, "Enter id-2 to search for: ");
        int id2 = acceptId(in);
        Cobol.displayNoAdvancing(out, "Enter id-3 to search for: ");
        int id3 = acceptId(in);

        searchAll(ITEM_TABLE, Item.KEY_ORDER, new Item(id1, id2, id3, "", ""))
                .ifPresentOrElse(item -> displayFoundItem(out, item),
                        () -> Cobol.display(out, "Item not found."));

        Cobol.display(out, " ");
        Cobol.display(out, RULE);
        Cobol.display(out, "Searching not keyed table using sequential search.");
        Cobol.displayNoAdvancing(out, "Enter id: ");
        int id = acceptId(in);

        int target = id;
        search(NO_KEY_ITEM_TABLE, item -> item.id() == target).ifPresentOrElse(item -> {
            Cobol.display(out, " Record found:");
            Cobol.display(out, "---------------");
            Cobol.display(out, "   ws-no-key-id: ", Pic.nine(item.id(), 4));
            Cobol.display(out, "ws-no-key-value: ", item.value());
            Cobol.display(out, " ");
        }, () -> Cobol.display(out, "Item not found."));

        Cobol.display(out, " ");
    }

    /**
     * SEARCH ALL: binary search over a table sorted by its keys. The comparator lists the keys
     * named in the WHEN condition; the table must already be in that order.
     */
    static <T> Optional<T> searchAll(List<T> table, Comparator<? super T> keys, T probe) {
        int idx = Collections.binarySearch(table, probe, keys);
        return idx >= 0 ? Optional.of(table.get(idx)) : Optional.empty();
    }

    /** SEARCH (sequential, from index 1): first occurrence satisfying the WHEN condition. */
    static <T> Optional<T> search(List<T> table, Predicate<? super T> when) {
        return table.stream().filter(when).findFirst();
    }

    private static int acceptId(BufferedReader in) {
        // ACCEPT into pic 9(4)
        return (int) Pic.acceptNumeric(Cobol.accept(in), 4);
    }

    private static void displayFoundItem(PrintStream out, Item item) {
        Cobol.display(out, " Record found:");
        Cobol.display(out, "----------------");
        Cobol.display(out, "Item id-1: ", Pic.nine(item.id1(), 4));
        Cobol.display(out, "Item id-2: ", Pic.nine(item.id2(), 4));
        Cobol.display(out, "Item id-3: ", Pic.nine(item.id3(), 4));
        Cobol.display(out, "Item Name: ", item.name());
        Cobol.display(out, "Item Date: ", item.date());
        Cobol.display(out, " ");
    }
}
