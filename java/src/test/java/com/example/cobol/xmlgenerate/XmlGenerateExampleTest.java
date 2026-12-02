package com.example.cobol.xmlgenerate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import com.example.cobol.common.Pic;
import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class XmlGenerateExampleTest {
    @Test
    void outputMatchesGolden() {
        String actual = StdoutCapture.run(() -> XmlGenerateExample.main(new String[0]));
        assertEquals(Golden.read("xmlgenerate", "xml_generate.txt"), actual);
    }

    /** Expected text produced by GnuCOBOL 3.1.2 (libxml2) for the same record. */
    @Test
    void suppressWhenSpacesAndEscapingMatchGnuCobol() {
        WsRecord record = new WsRecord();
        record.setName("A&B<C");
        record.setEnabled(true);
        XmlGenerateExample.Generated generated = XmlGenerateExample.generate(record, 256, false);
        assertFalse(generated.onException());
        String xml = "<ws-record enabled=\"true\"><name>A&amp;B&lt;C</name></ws-record>";
        assertEquals(xml, generated.output().stripTrailing());
        assertEquals(xml.length(), generated.count());
    }

    /** GnuCOBOL 3.1.2 writes A&gt;B&quot;&#13;C for this value (libxml2 escaping). */
    @Test
    void textEscapingMatchesLibxml2() {
        WsRecord record = new WsRecord();
        record.setName("A>B\"\rC");
        XmlGenerateExample.Generated generated = XmlGenerateExample.generate(record, 256, false);
        assertEquals("<ws-record enabled=\"false\"><name>A&gt;B&quot;&#13;C</name></ws-record>",
                generated.output().stripTrailing());
    }

    @Test
    void onlyTrailingSpacesAreRemoved() {
        assertEquals("a\t", WsRecord.xmlText("a\t  "));
        assertEquals("a \n", WsRecord.xmlText("a \n  "));
        assertEquals("a \n", WsRecord.xmlText("a \n"));
        assertEquals(null, WsRecord.xmlText("    "));
    }

    /** GnuCOBOL 3.1.2 results (output, count, XML-CODE) for this record in receivers of different sizes. */
    @ParameterizedTest
    @CsvSource({
        "22, 107, 400",
        "23, 108, 400",
        "50, 108, 400",
        "107, 108, 400",
        "108, 107, 0",
    })
    void receiverCapacityMatchesGnuCobol(int capacity, int count, int code) {
        WsRecord record = new WsRecord();
        record.setName("Test Name");
        record.setValue("Test Value");
        record.setEnabled(true);
        String full = XmlGenerateExample.XML_DECLARATION
                + "<ws-record enabled=\"true\"><name>Test Name</name><value>Test Value</value></ws-record>\n";
        String expected = Pic.x(full.substring(0, Math.min(capacity, full.length())).replaceFirst("\n+\\z", ""),
                capacity);
        XmlGenerateExample.Generated generated = XmlGenerateExample.generate(record, capacity, true);
        assertEquals(code, generated.xmlCode());
        assertEquals(count, generated.count());
        assertEquals(expected, generated.output());
    }
}
