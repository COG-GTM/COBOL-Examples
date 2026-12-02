package com.example.cobol.readcommandargs;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import java.io.PrintStream;
import java.util.Locale;

/** Port of read_cmd_line_args.cbl: shows the full command line and looks for "--test". */
public final class ReadCmdLineArgs {
    private static final int CMD_ARGS_LENGTH = 256;

    private ReadCmdLineArgs() {
    }

    public static void main(String[] args) {
        run(new CommandLineArguments("read_cmd_line_args", args), System.out);
    }

    static void run(CommandLineArguments arguments, PrintStream out) {
        Cobol.display(out, " ");
        Cobol.display(out, "Pass arg '--test' for special message");

        String wsCmdArgs = Pic.x(arguments.commandLine(), CMD_ARGS_LENGTH);
        Cobol.display(out, "Full command line args: ", wsCmdArgs);

        if (tallyAll(wsCmdArgs.toLowerCase(Locale.ROOT), "--test") > 0) {
            Cobol.display(out, "You entered the '--test' cmd arg!");
        }

        Cobol.display(out, " ");
    }

    /** INSPECT ... TALLYING FOR ALL: counts non-overlapping occurrences, scanning left to right. */
    static int tallyAll(String text, String pattern) {
        int count = 0;
        for (int i = text.indexOf(pattern); i >= 0; i = text.indexOf(pattern, i + pattern.length())) {
            count++;
        }
        return count;
    }
}
