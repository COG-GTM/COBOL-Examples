package com.example.cobol.comptest;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class CompTestTest {

    @Test
    void matchesGolden() {
        String out = StdoutCapture.run("42\n", () -> CompTest.main(new String[0]));
        assertEquals(Golden.read("comptest", "comp_test.txt"), out);
    }

    /** Expected values are the "COMP:" lines printed by the GnuCOBOL 3.1.2 build of comp_test.cbl. */
    @ParameterizedTest(name = "[{0}] -> {1}")
    @CsvSource(delimiter = '|', quoteCharacter = '"', value = {
        "42|042", "abc|000", "1234|123", "12345|123", "00042|000", "\"  123\"|001", "\" 12\"|012",
        "1.9|001", "9.99|009", ".5|000", "12x|012", "1x2|000", "x12|000", "-5|005", "+5|005", "5-|005",
        "1-2|000", "\"1 2\"|012", "\"1,5\"|015", "\"\"|000", "1e2|000"})
    void acceptIntoPic999FollowsGnuCobol(String input, String expected) {
        String out = StdoutCapture.run(input + "\n", () -> CompTest.main(new String[0]));
        String[] lines = out.split("\n");
        assertEquals("INPUT: INPUT: " + expected, lines[3]);
        assertEquals("COMP: " + expected, lines[4]);
    }

    @Test
    void endOfInputStoresZero() {
        String out = StdoutCapture.run("", () -> CompTest.main(new String[0]));
        assertEquals("COMP: 000\n", out.substring(out.lastIndexOf("COMP")));
    }

    @Test
    void compStoresAreTruncatedToThreeDigits() {
        assertEquals(234, CompTest.comp(1234));
        assertEquals(0, CompTest.comp(1000));
        assertEquals(345, NumericMove.moveAlphanumeric("12345.6", 3));
        assertEquals(7, NumericMove.moveAlphanumeric("\t7", 3));
    }
}
