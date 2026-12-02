package com.example.cobol.accept;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.common.ScreenSize;
import com.example.cobol.readcommandargs.CommandLineArguments;
import com.example.cobol.support.AnsiScreen;
import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.io.StringReader;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/**
 * Parity tests for accept.cbl, accept-secure.cbl and accept_from.cbl. The screen goldens record the
 * keystrokes sent to the COBOL program in a pseudo terminal (scripts/generate-golden.sh); here the
 * same keystrokes are fed to stdin with Enter ("\r") translated to "\n", as the terminal's ICRNL
 * setting does for a line-reading program.
 */
class AcceptTest {
    private static final String[] ACCEPT_FROM_ARGS = {"this is one cmd arg", "these", "are"};
    /** The moment the accept_from_line_mode golden was recorded (GnuCOBOL prints local time). */
    private static final Clock GOLDEN_CLOCK =
            Clock.fixed(LocalDateTime.of(2026, 12, 1, 22, 50, 6, 340_000_000).toInstant(ZoneOffset.UTC), ZoneOffset.UTC);
    private static final ScreenSize SIZE_80X24 = new ScreenSize(24, 80);

    @Test
    void acceptScreenMatchesGolden() {
        String out = StdoutCapture.run(keys("test\r", "x", "\r", "abc\r", "1234567890123456", "secret\r", "mixed\r"),
                () -> new AcceptExample(ScreenIo.system(), Duration.ofSeconds(1)).run());
        assertEquals(Golden.read("accept", "accept_screen.txt"), AnsiScreen.render(out, 24, 80));
    }

    @Test
    void acceptLineModePart() {
        String out = StdoutCapture.run(keys("test\r", "x", "\r", "abc\r", "1234567890123456", "secret\r", "mixed\r"),
                () -> new AcceptExample(ScreenIo.system(), Duration.ofSeconds(1)).run());
        assertEquals("Simple accept. Enter a value: You entered: test            \n"
                + "Press any key to enter screen mode.\n", lineModePart(out));
    }

    @Test
    void timeoutWithoutInputLeavesFieldBlank() {
        String out = StdoutCapture.run("test\n\n",
                () -> new AcceptExample(ScreenIo.system(), Duration.ofMillis(10)).run());
        List<String> screen = AnsiScreen.render(out, 24, 80).lines().collect(Collectors.toList());
        assertEquals("Enter value or wait 3 seconds:", screen.get(0));
        assertEquals("You entered:", screen.get(1));
    }

    @Test
    void autoSkipConsumesEnterTypedAfterAFullField() {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        ScreenIo io = new ScreenIo(new BufferedReader(new StringReader("1234567890123456\nnext\nab\n")), null,
                new PrintStream(buffer, true, StandardCharsets.UTF_8));
        assertEquals("1234567890123456", io.acceptAutoSkip(1, 1, 16));
        assertEquals("next", io.acceptLine());
        assertEquals("ab              ", io.acceptAutoSkip(1, 1, 16));
    }

    @Test
    void autoSkipConsumesCrLfAfterAFullField() {
        ScreenIo io = new ScreenIo(new BufferedReader(new StringReader("1234567890123456\r\nnext\r\n")), null,
                new PrintStream(new ByteArrayOutputStream(), true, StandardCharsets.UTF_8));
        assertEquals("1234567890123456", io.acceptAutoSkip(1, 1, 16));
        assertEquals("next", io.acceptLine());
    }

    @Test
    void autoSkipBackspaceDeletesPreviousCharacter() {
        ScreenIo io = new ScreenIo(new BufferedReader(new StringReader("abx\u007fc\b\bd\n")), null,
                new PrintStream(new ByteArrayOutputStream(), true, StandardCharsets.UTF_8));
        assertEquals("ad              ", io.acceptAutoSkip(1, 1, 16));
    }

    @Test
    void autoSkipBackspaceDeletesWholeSupplementaryCharacter() {
        ScreenIo io = new ScreenIo(new BufferedReader(new StringReader("a\uD83D\uDE00\u007fb\n")), null,
                new PrintStream(new ByteArrayOutputStream(), true, StandardCharsets.UTF_8));
        assertEquals("ab              ", io.acceptAutoSkip(1, 1, 16));
    }

    @Test
    void timeoutScaleFollowsGnuCobol() {
        assertEquals(Duration.ofSeconds(1), AcceptExample.timeoutUnit(null));
        assertEquals(Duration.ofSeconds(1), AcceptExample.timeoutUnit("0"));
        assertEquals(Duration.ofMillis(100), AcceptExample.timeoutUnit("1"));
        assertEquals(Duration.ofMillis(10), AcceptExample.timeoutUnit("2"));
        assertEquals(Duration.ofMillis(1), AcceptExample.timeoutUnit("3"));
    }

    @Test
    void timeUsesAsciiDigitsInAnyLocale() {
        java.util.Locale previous = java.util.Locale.getDefault();
        try {
            java.util.Locale.setDefault(java.util.Locale.forLanguageTag("ar-EG"));
            assertEquals("01020304", AcceptFrom.time(LocalDateTime.of(2026, 1, 1, 1, 2, 3, 40_000_000)));
        } finally {
            java.util.Locale.setDefault(previous);
        }
    }

    @Test
    void acceptSecureMatchesGolden() {
        String out = StdoutCapture.run(keys("password", "\r"), () -> AcceptSecure.run(ScreenIo.system()));
        assertEquals(Golden.read("accept", "accept_secure_screen.txt"), AnsiScreen.render(out, 24, 80));
    }

    @Test
    void acceptFromLineModeMatchesGoldenExactly() {
        String out = StdoutCapture.run("value\n", () -> acceptFrom(ACCEPT_FROM_ARGS, Map.of(), GOLDEN_CLOCK, "ubuntu"));
        assertEquals(Golden.read("accept", "accept_from_line_mode.txt"), lineModePart(out));
    }

    @Test
    void acceptFromLineModeWithSystemClockMatchesMaskedGolden() {
        String out = StdoutCapture.run("value\n", () -> acceptFrom(ACCEPT_FROM_ARGS, Map.of(),
                Clock.systemDefaultZone(), System.getProperty("user.name")));
        String actual = lineModePart(out);
        assertEquals(mask(Golden.read("accept", "accept_from_line_mode.txt")), mask(actual));
        assertTrue(actual.matches("(?s).*accept from date: \\d{6} +\n.*accept from time: \\d{8} +\n.*"), actual);
    }

    @Test
    void acceptFromScreenMatchesGolden() {
        String out = StdoutCapture.run(keys("value\r", "\r"),
                () -> acceptFrom(new String[] {"aa", "bb"}, Map.of(), GOLDEN_CLOCK, "tester"));
        assertEquals(Golden.snapshot("accept", "accept_from_screen.txt", 0), AnsiScreen.render(out, 24, 80));
        // The last snapshot was taken after one more Enter, echoed by the terminal once the program had ended.
        assertEquals(Golden.snapshot("accept", "accept_from_screen.txt", 1), AnsiScreen.render(out + "\r\n", 24, 80));
    }

    /** Expected lines produced by the GnuCOBOL 3.1.2 build of accept_from.cbl. */
    @Test
    void acceptFromWithPresetEnvironmentAndNoArguments() {
        String out = StdoutCapture.run("v\n",
                () -> acceptFrom(new String[0], Map.of("COB_TEST_ENV_KEY", "pre"), GOLDEN_CLOCK, null));
        List<String> lines = lineModePart(out).lines().collect(Collectors.toList());
        assertEquals("accept from command-line: " + " ".repeat(50), lines.get(5));
        assertEquals("accept from argument-number: 000000000" + " ".repeat(41), lines.get(6));
        assertEquals("Before environment setting set:", lines.get(7));
        assertEquals("accept from environment: pre" + " ".repeat(47), lines.get(8));
        assertEquals("accept from exception status: 000000000" + " ".repeat(41), lines.get(9));
        assertEquals("accept from user name: " + " ".repeat(50), lines.get(18));
    }

    @Test
    void timeHasHundredths() {
        assertEquals("01020304", AcceptFrom.time(LocalDateTime.of(2026, 1, 1, 1, 2, 3, 49_999_999)));
    }

    private static void acceptFrom(String[] args, Map<String, String> env, Clock clock, String user) {
        new AcceptFrom(new CommandLineArguments("accept_from", args), env, clock, user, () -> SIZE_80X24)
                .run(ScreenIo.system());
    }

    private static String keys(String... keystrokes) {
        return String.join("", keystrokes).replace('\r', '\n');
    }

    /**
     * The line-mode golden was recorded with stdout redirected, where GnuCOBOL stops when the program
     * switches to screen mode; compare what was written before the first escape sequence.
     */
    private static String lineModePart(String out) {
        int esc = out.indexOf('\u001b');
        return esc < 0 ? out : out.substring(0, esc);
    }

    /** Masks the values that depend on when and by whom the program runs. */
    private static String mask(String text) {
        return text.replaceAll("(?m)^(accept from (date|date yyyymmdd|day|day yyyyddd|time|day-of-week|user name): ).*$",
                "$1<masked>");
    }

}
