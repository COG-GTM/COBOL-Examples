package com.example.cobol.jsongenerate;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import com.fasterxml.jackson.core.JsonFactoryBuilder;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.SerializableString;
import com.fasterxml.jackson.core.io.CharacterEscapes;
import com.fasterxml.jackson.core.io.SerializedString;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import java.io.PrintStream;

/** Port of json_generate/json_generate.cbl: JSON GENERATE of a record, using Jackson. */
public final class JsonGenerateExample {
    /** Size of ws-json-output (PIC X(256)). */
    public static final int OUTPUT_LENGTH = 256;

    /** JSON-CODE set when the document does not fit the receiving item. */
    public static final int JSON_CODE_RECEIVER_TOO_SMALL = 1;

    private static final ObjectMapper MAPPER = new ObjectMapper(
            new JsonFactoryBuilder().characterEscapes(new SlashEscapes()).build())
            .enable(SerializationFeature.WRAP_ROOT_VALUE);

    /** libjson-c (JSON_C_TO_STRING_PLAIN, as GnuCOBOL uses it) writes '/' as "\/"
     * and control characters as lower-case hex escapes. */
    private static final class SlashEscapes extends CharacterEscapes {
        private final int[] asciiEscapes = standardAsciiEscapesForJSON();

        SlashEscapes() {
            asciiEscapes['/'] = '/';
            for (int c = 0; c < 0x20; c++) {
                if (asciiEscapes[c] == ESCAPE_STANDARD) {
                    asciiEscapes[c] = ESCAPE_CUSTOM;
                }
            }
        }

        @Override
        public int[] getEscapeCodesForAscii() {
            return asciiEscapes;
        }

        @Override
        public SerializableString getEscapeSequence(int ch) {
            return new SerializedString(String.format("\\u%04x", ch));
        }
    }

    /** Result of JSON GENERATE: the receiving item, COUNT IN value and JSON-CODE. */
    public record Generated(String output, int count, int jsonCode) {
        public boolean onException() {
            return jsonCode != 0;
        }
    }

    private JsonGenerateExample() {
    }

    public static void main(String[] args) {
        run(System.out);
    }

    public static void run(PrintStream out) {
        WsRecord record = new WsRecord();
        record.setName("Test Name");
        record.setValue("Test Value");
        record.setEnabled(true);

        Generated generated = generate(record, OUTPUT_LENGTH);
        if (generated.onException()) {
            Cobol.display(out, "Error generating JSON error ", Pic.signed(generated.jsonCode(), 9));
            return;
        }
        Cobol.display(out, "JSON document successfully generated.");

        Cobol.display(out, "Generated JSON for record: ", record.display());
        Cobol.display(out, "----------------------------");
        Cobol.display(out, Cobol.trim(generated.output()));
        Cobol.display(out, "----------------------------");
        Cobol.display(out, "JSON output character count: ", Pic.nine(generated.count(), 4));
        Cobol.display(out, "Done.");
    }

    /** JSON GENERATE output FROM record COUNT IN count, into a PIC X(capacity) item. */
    public static Generated generate(WsRecord record, int capacity) {
        String json;
        try {
            json = MAPPER.writeValueAsString(record);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
        int code = json.length() > capacity ? JSON_CODE_RECEIVER_TOO_SMALL : 0;
        return new Generated(Pic.x(json, capacity), json.length(), code);
    }
}
