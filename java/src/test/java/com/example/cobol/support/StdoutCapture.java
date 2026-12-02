package com.example.cobol.support;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;

/**
 * Test harness that runs a program's {@code main} with System.in replaced by the given text and
 * System.out captured. Output is decoded as ISO-8859-1 so raw bytes (e.g. a REDEFINES over COMP-2)
 * compare byte-for-byte with the GnuCOBOL golden files.
 */
public final class StdoutCapture {

    @FunctionalInterface
    public interface Program {
        void run() throws Exception;
    }

    private StdoutCapture() {
    }

    public static String run(Program program) {
        return run("", program);
    }

    public static synchronized String run(String stdin, Program program) {
        InputStream originalIn = System.in;
        PrintStream originalOut = System.out;
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        try (PrintStream capture = new PrintStream(buffer, true, StandardCharsets.UTF_8)) {
            System.setIn(new ByteArrayInputStream(stdin.getBytes(StandardCharsets.UTF_8)));
            System.setOut(capture);
            program.run();
        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException(e);
        } finally {
            System.setIn(originalIn);
            System.setOut(originalOut);
        }
        return buffer.toString(StandardCharsets.ISO_8859_1);
    }
}
