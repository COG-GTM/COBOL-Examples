package com.example.cobol.jsongenerate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import org.junit.jupiter.api.Test;

class JsonGenerateExampleTest {
    @Test
    void outputMatchesGolden() {
        String actual = StdoutCapture.run(() -> JsonGenerateExample.main(new String[0]));
        assertEquals(Golden.read("jsongenerate", "json_generate.txt"), actual);
    }

    @Test
    void trailingSpacesAreDroppedButBlankFieldsKeepOneSpace() {
        WsRecord record = new WsRecord();
        record.setName("A \"q\" ");
        JsonGenerateExample.Generated generated = JsonGenerateExample.generate(record, 256);
        assertFalse(generated.onException());
        String json = "{\"ws-record\":{\"name\":\"A \\\"q\\\"\",\"value\":\" \",\"ws-record-blank\":\" \","
                + "\"enabled\":\"false\"}}";
        assertEquals(json, generated.output().stripTrailing());
        assertEquals(json.length(), generated.count());
    }

    @Test
    void slashIsEscapedLikeLibjsonC() {
        WsRecord record = new WsRecord();
        record.setName("a/b");
        JsonGenerateExample.Generated generated = JsonGenerateExample.generate(record, 256);
        assertTrue(generated.output().startsWith("{\"ws-record\":{\"name\":\"a\\/b\","), generated.output());
    }

    @Test
    void controlCharactersUseLowerCaseHexLikeLibjsonC() {
        WsRecord record = new WsRecord();
        record.setName("a\u001f\tb");
        JsonGenerateExample.Generated generated = JsonGenerateExample.generate(record, 256);
        assertTrue(generated.output().startsWith("{\"ws-record\":{\"name\":\"a\\u001f\\tb\","), generated.output());
    }

    @Test
    void onlyTrailingSpacesAreRemoved() {
        assertEquals("a\t", WsRecord.jsonText("a\t  "));
        assertEquals("a \n", WsRecord.jsonText("a \n  "));
        assertEquals("a \n", WsRecord.jsonText("a \n"));
        assertEquals(" ", WsRecord.jsonText("    "));
        assertEquals("a ", WsRecord.jsonText("a \0b  "));
        assertEquals("", WsRecord.jsonText("\0   "));
    }

    @Test
    void documentLongerThanReceiverRaisesException() {
        WsRecord record = new WsRecord();
        record.setEnabled(true);
        JsonGenerateExample.Generated generated = JsonGenerateExample.generate(record, 20);
        assertTrue(generated.onException());
        assertEquals(JsonGenerateExample.JSON_CODE_RECEIVER_TOO_SMALL, generated.jsonCode());
        assertEquals("{\"ws-record\":{\"name\"", generated.output());
    }

    @Test
    void groupDisplayIsFixedWidth() {
        WsRecord record = new WsRecord();
        record.setName("Longer than ten");
        assertEquals("Longer tha" + " ".repeat(20) + "false", record.display());
        assertEquals(35, record.display().length());
        assertFalse(record.isEnabled());
    }
}
