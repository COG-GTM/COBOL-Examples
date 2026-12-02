package com.example.cobol.readcommandargs;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import java.io.PrintStream;

/** Port of read_specific_cmd_line_args.cbl: prints each command line argument on its own line. */
public final class ReadSpecificCmdLineArgs {
    private static final int CMD_ARGS_LENGTH = 99;

    private ReadSpecificCmdLineArgs() {
    }

    public static void main(String[] args) {
        run(new CommandLineArguments("read_specific_cmd_line_args", args), System.out);
    }

    static void run(CommandLineArguments arguments, PrintStream out) {
        String wsCmdArgs = Pic.x("", CMD_ARGS_LENGTH);
        int wsNumArgs = arguments.count();
        for (int wsCounter = 1; wsCounter <= wsNumArgs; wsCounter++) {
            arguments.selectArgument(wsCounter);
            wsCmdArgs = arguments.nextValue().map(v -> Pic.x(v, CMD_ARGS_LENGTH)).orElse(wsCmdArgs);
            Cobol.display(out, wsCmdArgs);
        }
    }
}
