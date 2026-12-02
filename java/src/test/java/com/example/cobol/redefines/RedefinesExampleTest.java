package com.example.cobol.redefines;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

class RedefinesExampleTest {

    @Test
    void matchesGnuCobolOutput() {
        String actual = StdoutCapture.run(() -> RedefinesExample.main(new String[0]));
        assertEquals(Golden.read("redefines", "redefines.txt"), actual);
    }

    @Test
    void repeatedRunsPrintTheSameOutput() {
        String once = StdoutCapture.run(() -> RedefinesExample.main(new String[0]));
        String twice = StdoutCapture.run(() -> {
            RedefinesExample example = new RedefinesExample(System.out);
            example.run();
            example.run();
        });
        assertEquals(once + once, twice);
    }

    @Test
    void corpNameIsAViewOverFirstAndLastName() {
        CustomerRecord c = new CustomerRecord();
        c.setCorpName("SET CORP VALUE");
        assertEquals("SET CORP V", c.firstName());
        assertEquals("ALUE                ", c.lastName());

        c.setFirstName("first");
        assertEquals("first     ALUE                ", c.corpName());
    }

    @Test
    void compValueSharesBytesWithDisplayValue() {
        DataTypeRecord d = new DataTypeRecord();
        d.setDisplayValue("ABC123");
        assertEquals(6.041250258948924E-154, d.compValue());

        d.setCompValue(12345.63);
        byte[] expected = {0x3d, 0x0a, (byte) 0xd7, (byte) 0xa3, (byte) 0xd0, 0x1c, (byte) 0xc8, 0x40, ' ', ' '};
        assertArrayEquals(expected, d.displayValue());
        assertEquals(12345.63, d.compValue());
    }

    @Test
    void groupStorageLayout() {
        CustomerRecord c = new CustomerRecord();
        c.setType(CustomerRecord.TYPE_CORP);
        c.setCorpName("acme");
        c.setStreetAddress("1 main st");
        c.setState("CA");
        c.setZipCode(1234);
        String expected = "2" + String.format("%-30s", "acme") + String.format("%-20s", "1 main st") + "CA" + "01234";
        assertEquals(expected, new String(c.bytes(), StandardCharsets.ISO_8859_1));
    }
}
