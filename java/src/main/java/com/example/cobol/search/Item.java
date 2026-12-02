package com.example.cobol.search;

import com.example.cobol.common.Pic;
import java.util.Comparator;

/**
 * One occurrence of ws-item-table: ascending keys id1, id2 and descending key id3.
 * The date group (year "/" month "/" day) is kept as its display form.
 */
public record Item(int id1, int id2, int id3, String name, String date) {

    /** ASCENDING KEY ws-item-id-1, ws-item-id-2, DESCENDING KEY ws-item-id-3. */
    public static final Comparator<Item> KEY_ORDER = Comparator.comparingInt(Item::id1)
            .thenComparingInt(Item::id2)
            .thenComparing(Comparator.comparingInt(Item::id3).reversed());

    public Item {
        name = Pic.x(name, 16);
        date = Pic.x(date, 10);
    }
}
