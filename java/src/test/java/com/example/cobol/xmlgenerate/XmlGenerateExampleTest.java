package com.example.cobol.xmlgenerate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import org.junit.jupiter.api.Test;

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

    @Test
    void onlyTrailingSpacesAreRemoved() {
        assertEquals("a\t", WsRecord.xmlText("a\t  "));
        assertEquals("a \n", WsRecord.xmlText("a \n  "));
        assertEquals("a \n", WsRecord.xmlText("a \n"));
        assertEquals(null, WsRecord.xmlText("    "));
    }

    /** GnuCOBOL 3.1.2 sets XML-CODE 400 and keeps the truncated document in the receiver. */
    @Test
    void documentLongerThanReceiverRaisesException() {
        WsRecord record = new WsRecord();
        record.setName("Test Name");
        record.setValue("Test Value");
        record.setEnabled(true);
        XmlGenerateExample.Generated generated = XmlGenerateExample.generate(record, 50, true);
        assertTrue(generated.onException());
        assertEquals(400, generated.xmlCode());
        assertEquals("<?xml version=\"1.0\"?>\n<ws-record enabled=\"true\"><n", generated.output());
        assertEquals(107, generated.count());
    }
}
