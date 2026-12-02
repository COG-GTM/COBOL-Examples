package com.example.cobol.trim;

import static com.example.cobol.trim.TrimFunction.Mode.LEADING;
import static com.example.cobol.trim.TrimFunction.Mode.TRAILING;
import static org.junit.jupiter.api.Assertions.assertEquals;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import org.junit.jupiter.api.Test;

class TrimExampleTest {
    @Test
    void matchesGoldenOutput() {
        String actual = StdoutCapture.run(() -> TrimExample.main(new String[0]));
        assertEquals(Golden.read("trim", "trim.txt"), actual);
    }

    @Test
    void trimsSpacesOnly() {
        assertEquals("a b", TrimFunction.trim("  a b  "));
        assertEquals("a b  ", TrimFunction.trim("  a b  ", LEADING));
        assertEquals("  a b", TrimFunction.trim("  a b  ", TRAILING));
        assertEquals("\ta\t", TrimFunction.trim(" \ta\t "));
    }

    @Test
    void allSpacesTrimToEmpty() {
        assertEquals("", TrimFunction.trim("     "));
        assertEquals("", TrimFunction.trim("     ", LEADING));
        assertEquals("", TrimFunction.trim("     ", TRAILING));
    }
}
