package com.example.cobol.numvaltest;

import static org.junit.jupiter.api.Assertions.assertEquals;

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
}
