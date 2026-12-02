package com.example.cobol.xmlgenerate;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import com.ctc.wstx.stax.WstxOutputFactory;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.dataformat.xml.XmlFactory;
import com.fasterxml.jackson.dataformat.xml.XmlMapper;
import java.io.FilterWriter;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.PrintStream;
import java.io.UnsupportedEncodingException;
import java.io.Writer;
import javax.xml.stream.XMLOutputFactory;
import org.codehaus.stax2.XMLOutputFactory2;
import org.codehaus.stax2.io.EscapingWriterFactory;

/** Port of xml_generate/xml_generate.cbl: XML GENERATE of a record, using Jackson XML. */
public final class XmlGenerateExample {
    /** Size of ws-xml-output (PIC X(256)). */
    public static final int OUTPUT_LENGTH = 256;

    /** XML-CODE GnuCOBOL sets when the document does not fit the receiving item. */
    public static final int XML_CODE_RECEIVER_TOO_SMALL = 400;

    /** What GnuCOBOL (libxml2) writes for WITH XML-DECLARATION. */
    public static final String XML_DECLARATION = "<?xml version=\"1.0\"?>\n";

    private static final XmlMapper MAPPER = new XmlMapper(XmlFactory.builder()
            .xmlOutputFactory(libxml2Escaping())
            .build());

    private static XMLOutputFactory libxml2Escaping() {
        XMLOutputFactory factory = new WstxOutputFactory();
        factory.setProperty(XMLOutputFactory2.P_TEXT_ESCAPER, new Libxml2Escapes(false));
        factory.setProperty(XMLOutputFactory2.P_ATTR_VALUE_ESCAPER, new Libxml2Escapes(true));
        return factory;
    }

    /** Escapes text and attribute values the way libxml2's xmlTextWriter does. */
    private record Libxml2Escapes(boolean attribute) implements EscapingWriterFactory {
        @Override
        public Writer createEscapingWriterFor(Writer w, String enc) {
            return new FilterWriter(w) {
                @Override
                public void write(int c) throws IOException {
                    String escape = escape((char) c);
                    if (escape == null) {
                        out.write(c);
                    } else {
                        out.write(escape);
                    }
                }

                @Override
                public void write(char[] cbuf, int off, int len) throws IOException {
                    for (int i = off; i < off + len; i++) {
                        write(cbuf[i]);
                    }
                }

                @Override
                public void write(String str, int off, int len) throws IOException {
                    for (int i = off; i < off + len; i++) {
                        write(str.charAt(i));
                    }
                }
            };
        }

        @Override
        public Writer createEscapingWriterFor(OutputStream out, String enc) throws UnsupportedEncodingException {
            return createEscapingWriterFor(new OutputStreamWriter(out, enc), enc);
        }

        private String escape(char c) {
            return switch (c) {
                case '&' -> "&amp;";
                case '<' -> "&lt;";
                case '>' -> "&gt;";
                case '"' -> "&quot;";
                case '\r' -> "&#13;";
                case '\n' -> attribute ? "&#10;" : null;
                case '\t' -> attribute ? "&#9;" : null;
                default -> null;
            };
        }
    }

    /** Result of XML GENERATE: the receiving item, COUNT IN value and XML-CODE. */
    public record Generated(String output, int count, int xmlCode) {
        public boolean onException() {
            return xmlCode != 0;
        }
    }

    private XmlGenerateExample() {
    }

    public static void main(String[] args) {
        run(System.out);
    }

    public static void run(PrintStream out) {
        WsRecord record = new WsRecord();
        record.setName("Test Name");
        record.setValue("Test Value");
        record.setEnabled(true);

        Generated generated = generate(record, OUTPUT_LENGTH, true);
        if (generated.onException()) {
            Cobol.display(out, "Error generating xml error ", Pic.signed(generated.xmlCode(), 9));
            return;
        }
        Cobol.display(out, "XML document successfully generated.");

        Cobol.display(out, "Generated xml for record: ", record.display());
        Cobol.display(out, "----------------------------");
        Cobol.display(out, Cobol.trim(generated.output()));
        Cobol.display(out, "----------------------------");
        Cobol.display(out, "XML output character count: ", Pic.nine(generated.count(), 4));
        Cobol.display(out, "Done.");
    }

    /** XML GENERATE output FROM record COUNT IN count [WITH XML-DECLARATION], into PIC X(capacity). */
    public static Generated generate(WsRecord record, int capacity, boolean withDeclaration) {
        String xml;
        try {
            xml = (withDeclaration ? XML_DECLARATION : "") + MAPPER.writeValueAsString(record);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
        // libxml2 ends the document with a newline; GnuCOBOL strips newlines from the end of the copied part.
        String buffer = xml + "\n";
        int copyLength = Math.min(buffer.length(), capacity);
        int count = buffer.length();
        int newlines = 0;
        while (copyLength > 0 && buffer.charAt(copyLength - 1) == '\n') {
            copyLength--;
            count--;
            newlines++;
        }
        int code = buffer.length() - newlines > copyLength ? XML_CODE_RECEIVER_TOO_SMALL : 0;
        return new Generated(Pic.x(buffer.substring(0, copyLength), capacity), count, code);
    }
}
