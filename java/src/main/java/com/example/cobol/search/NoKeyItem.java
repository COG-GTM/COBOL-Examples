package com.example.cobol.search;

import com.example.cobol.common.Pic;

/** One occurrence of ws-no-key-item-table (no key, unsorted). */
public record NoKeyItem(int id, String value) {
    public NoKeyItem {
        value = Pic.x(value, 25);
    }
}
