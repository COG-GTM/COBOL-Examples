package com.example.cobol.readcommandargs;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.common.Pic;
import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class ReadCommandArgsTest {

    @Test
    void fullCommandLineWithTestFlag() {
        String out = StdoutCapture.run(() -> ReadCmdLineArgs.main(new String[] {"--TEST", "foo"}));
        assertEquals(Golden.read("readcommandargs", "full_with_test.txt"), out);
    }

    @Test
    void fullCommandLineWithoutArgs() {
        String out = StdoutCapture.run(() -> ReadCmdLineArgs.main(new String[0]));
        assertEquals(Golden.read("readcommandargs", "full_no_args.txt"), out);
    }

    @Test
    void specificArgsOneByOne() {
        String out = StdoutCapture.run(() -> ReadSpecificCmdLineArgs.main(new String[] {"one", "two", "three"}));
        assertEquals(Golden.read("readcommandargs", "specific.txt"), out);
    }

    /** Expected output produced by the GnuCOBOL 3.1.2 build of read_specific_cmd_line_args.cbl. */
    @Test
    void specificArgsKeepEmbeddedSpacesAndBlankArguments() {
        String out = StdoutCapture.run(() -> ReadSpecificCmdLineArgs.main(new String[] {"a b", "", "c"}));
        assertEquals(Pic.x("a b", 99) + "\n" + Pic.x("", 99) + "\n" + Pic.x("c", 99) + "\n", out);
        assertEquals("", StdoutCapture.run(() -> ReadSpecificCmdLineArgs.main(new String[0])));
    }

    @Test
    void testFlagIsMatchedCaseInsensitivelyAnywhereOnTheLine() {
        String out = StdoutCapture.run(() -> ReadCmdLineArgs.main(new String[] {"a", "--Test"}));
        assertTrue(out.contains("You entered the '--test' cmd arg!"));
        assertEquals(2, ReadCmdLineArgs.tallyAll("--test--test", "--test"));
        assertEquals(0, ReadCmdLineArgs.tallyAll("-test", "--test"));
    }

    @Test
    void argumentPointerFollowsLibcobRules() {
        CommandLineArguments args = new CommandLineArguments("prog", "x", "y");
        assertEquals("x y", args.commandLine());
        assertEquals(Optional.of("x"), args.nextValue());
        assertEquals(Optional.of("y"), args.nextValue());
        assertEquals(Optional.empty(), args.nextValue());
        assertTrue(args.selectArgument(0));
        assertEquals(Optional.of("prog"), args.nextValue());
        assertFalse(args.selectArgument(3));
        assertEquals(" ", new CommandLineArguments("prog").commandLine());
    }
}
