package com.example.cobol.subprogram;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import org.junit.jupiter.api.Test;

class MainAppTest {

    @Test
    void aaaBbb() {
        assertEquals(Golden.read("subprogram", "aaa_bbb.txt"),
                StdoutCapture.run("aaa\nbbb\n", () -> MainApp.main(new String[0])));
    }

    @Test
    void helloWorld() {
        assertEquals(Golden.read("subprogram", "hello_world.txt"),
                StdoutCapture.run("hello\nworld\n", () -> MainApp.main(new String[0])));
    }

    @Test
    void byContentLeavesCallerUnchangedAndByReferenceUpdatesIt() {
        SubApp sub = new SubApp(new PrintStream(new ByteArrayOutputStream()));
        PicX a = new PicX(10);
        PicX b = new PicX(10);
        a.set("one");
        b.set("two");

        sub.call(a.copy(), b.copy());
        assertEquals("one       ", a.get());

        sub.call(a, b);
        assertEquals("replace1  ", a.get());
        assertEquals("replace2  ", b.get());
    }

    @Test
    void picXTruncatesAndPads() {
        PicX x = new PicX(10);
        x.set("abcdefghijklm");
        assertEquals("abcdefghij", x.get());
        x.set("ab");
        assertEquals("ab        ", x.get());
    }
}
