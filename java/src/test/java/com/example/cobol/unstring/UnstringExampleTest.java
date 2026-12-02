package com.example.cobol.unstring;

import static com.example.cobol.unstring.Unstring.Delimiter.all;
import static com.example.cobol.unstring.Unstring.Delimiter.of;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import com.example.cobol.unstring.Unstring.Field;
import com.example.cobol.unstring.Unstring.Result;
import java.util.List;
import org.junit.jupiter.api.Test;

class UnstringExampleTest {
    @Test
    void matchesGoldenOutput() {
        String actual = StdoutCapture.run(() -> UnstringExample.main(new String[0]));
        assertEquals(Golden.read("unstring", "unstring.txt"), actual);
    }

    @Test
    void delimiterWithoutAllYieldsEmptyFields() {
        Result r = Unstring.unstring("a,,b", List.of(of(",")), 3);
        assertEquals(List.of(new Field("a", ",", 1), new Field("", ",", 0), new Field("b", "", 1)), r.fields());
        assertEquals(5, r.pointer());
        assertFalse(r.overflow());
    }

    @Test
    void allDelimiterCollapsesRepeats() {
        Result r = Unstring.unstring("a,,b", List.of(all(",")), 3);
        assertEquals(List.of(new Field("a", ",", 1), new Field("b", "", 1)), r.fields());
        assertEquals(2, r.tally());
    }

    @Test
    void overflowWhenReceiversRunOut() {
        Result r = Unstring.unstring("a b c", List.of(of(" ")), 2);
        assertEquals(2, r.tally());
        assertEquals(5, r.pointer());
        assertTrue(r.overflow());
    }

    @Test
    void overflowWhenPointerOutsideSource() {
        assertTrue(Unstring.unstring("abc", List.of(of(" ")), 0, 1).overflow());
        Result r = Unstring.unstring("abc", List.of(of(" ")), 4, 1);
        assertTrue(r.overflow());
        assertEquals(0, r.tally());
        assertEquals(4, r.pointer());
    }

    @Test
    void multiCharacterDelimitersAreTriedInOrder() {
        Result r = Unstring.unstring("x--y-z", List.of(of("--"), of("-")), 3);
        assertEquals(List.of(new Field("x", "--", 1), new Field("y", "-", 1), new Field("z", "", 1)), r.fields());
    }

    @Test
    void dollarEditedPicture() {
        assertEquals("$123,456.12", UnstringExample.dollarEdited(12345612));
        assertEquals("$000,001.05", UnstringExample.dollarEdited(105));
    }

    @Test
    void delimiterListIsRequired() {
        assertThrows(IllegalArgumentException.class, () -> Unstring.unstring("ABCD", List.of(), 2));
    }
}
