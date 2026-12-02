package com.example.cobol.search;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class SearchExampleTest {
    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
        "'2\n3\n0103\n0498\n1\n'|found.txt",
        "'9\n1\n0101\n0499\n7\n'|not_found.txt"
    })
    void matchesGoldenOutput(String stdin, String golden) {
        String actual = StdoutCapture.run(stdin, () -> SearchExample.main(new String[0]));
        assertEquals(Golden.read("search", golden), actual);
    }

    @Test
    void itemTableIsInKeyOrder() {
        List<Item> sorted = new ArrayList<>(SearchExample.ITEM_TABLE);
        sorted.sort(Item.KEY_ORDER);
        assertEquals(SearchExample.ITEM_TABLE, sorted);
    }

    @Test
    void searchAllMatchesEveryKey() {
        Item probe = new Item(1, 101, 500, "", "");
        assertEquals("test item 1     ",
                SearchExample.searchAll(SearchExample.ITEM_TABLE, Item.KEY_ORDER, probe).orElseThrow().name());
        assertTrue(SearchExample.searchAll(SearchExample.ITEM_TABLE, Item.KEY_ORDER,
                new Item(1, 101, 499, "", "")).isEmpty());
        assertTrue(SearchExample.searchAll(SearchExample.ITEM_TABLE, Comparator.comparingInt(Item::id1),
                new Item(4, 0, 0, "", "")).isEmpty());
    }

    @Test
    void sequentialSearchReturnsFirstMatchInTableOrder() {
        List<NoKeyItem> table = List.of(new NoKeyItem(5, "first"), new NoKeyItem(5, "second"));
        assertEquals("first", SearchExample.search(table, i -> i.id() == 5).orElseThrow().value().strip());
        assertTrue(SearchExample.search(SearchExample.NO_KEY_ITEM_TABLE, i -> i.id() == 4).isEmpty());
    }

    @Test
    void keyOrderUsesSecondAndDescendingThirdKey() {
        Item a = new Item(1, 1, 9, "a", "");
        Item b = new Item(1, 1, 5, "b", "");
        Item c = new Item(1, 2, 9, "c", "");
        Item d = new Item(1, 2, 1, "d", "");
        List<Item> table = new ArrayList<>(List.of(d, c, b, a));
        table.sort(Item.KEY_ORDER);
        assertEquals(List.of(a, b, c, d), table);
        for (Item item : table) {
            assertEquals(item, SearchExample.searchAll(table, Item.KEY_ORDER,
                    new Item(item.id1(), item.id2(), item.id3(), "", "")).orElseThrow());
        }
        assertTrue(SearchExample.searchAll(table, Item.KEY_ORDER, new Item(1, 1, 1, "", "")).isEmpty());
    }
}
