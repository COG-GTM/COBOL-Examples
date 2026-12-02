package com.example.cobol.numvaltest;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.example.cobol.common.Pic;
import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class NumvalExampleTest {
    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
        "'12.5\n30\n'|decimal.txt",
        "' -3.25 \n7\n'|negative.txt"
    })
    void matchesGoldenOutput(String stdin, String golden) {
        String actual = StdoutCapture.run(stdin, () -> NumvalExample.main(new String[0]));
        assertEquals(Golden.read("numvaltest", golden), actual);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
        "12.5      |30|42.5",
        "' -3.25   '|7|3.75",
        "abc       |5|5",
        "'1.5-     '|0|-1.5"
    })
    void totalIsNumvalPlusNumericField(String xVal, long nineVal, double expected) {
        assertEquals(expected, NumvalExample.total(xVal, nineVal));
    }

    /** Expected values from running numval_test.cbl with GnuCOBOL 3.1.2 (second input 0). */
    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
        "0.1|0.09999999999999999",
        "-0.1|-0.09999999999999999",
        "9.95|9.949999999999999",
        "0.01|0.009999999999999998",
        "1.1|1.1",
        "0.3|0.3",
        "12 CR|-12"
    })
    void comp2TotalMatchesGnuCobolDisplay(String first, String expected) {
        assertEquals(expected, Pic.comp2(NumvalExample.total(Pic.x(first, 10), 0)));
    }
}
