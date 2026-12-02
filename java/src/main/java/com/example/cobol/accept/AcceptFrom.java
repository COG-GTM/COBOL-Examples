package com.example.cobol.accept;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import com.example.cobol.common.ScreenSize;
import com.example.cobol.readcommandargs.CommandLineArguments;
import java.io.PrintStream;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.function.Supplier;

/**
 * Port of accept_from.cbl: ACCEPT ... FROM command line, arguments, environment, exception status,
 * date/time, user name, console, screen lines/columns and CBL_GET_SCR_SIZE.
 */
public final class AcceptFrom {
    /** EC-IMP-ACCEPT, the exception raised by ACCEPT FROM ENVIRONMENT for an unset variable. */
    static final int EC_IMP_ACCEPT = 0x0601;
    private static final String ENV_KEY = "COB_TEST_ENV_KEY";
    private static final int INPUT_LENGTH = 50;

    private final CommandLineArguments arguments;
    private final Map<String, String> environment;
    private final Clock clock;
    private final String userName;
    private final Supplier<ScreenSize> screenSize;
    private int lastException;

    /**
     * @param environment initial environment; SET ENVIRONMENT updates this copy (Java cannot change
     *     the process environment)
     * @param userName login name, or null when unknown
     */
    AcceptFrom(CommandLineArguments arguments, Map<String, String> environment, Clock clock, String userName,
            Supplier<ScreenSize> screenSize) {
        this.arguments = arguments;
        this.environment = new HashMap<>(environment);
        this.clock = clock;
        this.userName = userName;
        this.screenSize = screenSize;
    }

    public static void main(String[] args) {
        new AcceptFrom(new CommandLineArguments("accept_from", args), System.getenv(), Clock.systemDefaultZone(),
                System.getProperty("user.name"), ScreenSize::current).run(ScreenIo.system());
    }

    void run(ScreenIo io) {
        PrintStream out = io.out();
        Cobol.display(out, " ");
        Cobol.display(out, "ACCEPT... FROM... Example Program");
        Cobol.display(out, "---------------------------------");
        Cobol.display(out, "Pass command line parameters to demo that feature");
        Cobol.display(out, " ");

        String wsInput = field(arguments.commandLine());
        Cobol.display(out, "accept from command-line: ", wsInput);

        wsInput = field(Pic.nine(arguments.count(), 9));
        Cobol.display(out, "accept from argument-number: ", wsInput);

        int wsMaxArgs = arguments.count();
        for (int wsIdx = 1; wsIdx <= wsMaxArgs; wsIdx++) {
            arguments.selectArgument(wsIdx);
            wsInput = arguments.nextValue().map(AcceptFrom::field).orElse(wsInput);
            Cobol.display(out, "accept from argument-value: ", wsInput);
        }

        Cobol.display(out, "Before environment setting set:");
        wsInput = acceptFromEnvironment(ENV_KEY);
        Cobol.display(out, "accept from environment: ", wsInput);

        wsInput = field(Pic.nine(lastException, 9));
        Cobol.display(out, "accept from exception status: ", wsInput);

        environment.put(ENV_KEY, "NOW SET!");

        Cobol.display(out, "After environment setting set:");
        wsInput = acceptFromEnvironment(ENV_KEY);
        Cobol.display(out, "accept from environment: ", wsInput);

        LocalDateTime now = LocalDateTime.now(clock);
        Cobol.display(out, "accept from date: ", field(now.format(DateTimeFormatter.ofPattern("yyMMdd"))));
        Cobol.display(out, "accept from date yyyymmdd: ", field(now.format(DateTimeFormatter.ofPattern("yyyyMMdd"))));
        Cobol.display(out, "accept from day: ", field(now.format(DateTimeFormatter.ofPattern("yyDDD"))));
        Cobol.display(out, "accept from day yyyyddd: ", field(now.format(DateTimeFormatter.ofPattern("yyyyDDD"))));
        Cobol.display(out, "accept from time: ", field(time(now)));
        Cobol.display(out, "accept from day-of-week: ", field(Integer.toString(now.getDayOfWeek().getValue())));
        Cobol.display(out, "accept from user name: ", field(userName == null ? " " : userName));

        Cobol.displayNoAdvancing(out, "Enter value: ");
        wsInput = field(io.acceptLine());
        Cobol.display(out, "accept from console: ", wsInput);

        Cobol.display(out, "Press enter to enter screen mode.");
        io.acceptOmitted();

        ScreenSize size = screenSize.get();
        wsInput = field(Pic.nine(size.lines(), 9));
        io.displayAt(2, 1, "accept from lines: ");
        io.displayAt(2, 20, wsInput);

        wsInput = field(Pic.nine(size.columns(), 9));
        io.displayAt(3, 1, "accept from columns: ");
        io.displayAt(3, 22, wsInput);

        io.displayAt(4, 1, "Using CBL_GET_SCR_SIZE instead: ");
        int wsNumLines = size.lines() & 0xFF;
        int wsNumCols = size.columns() & 0xFF;
        io.displayAt(5, 1, "Num lines: ");
        io.displayAt(5, 14, Pic.nine(wsNumLines, 3));
        io.displayAt(6, 1, "Num cols: ");
        io.displayAt(6, 14, Pic.nine(wsNumCols, 3));

        io.close();
    }

    /** ACCEPT FROM ENVIRONMENT: the value, or a space and EC-IMP-ACCEPT when the variable is unset. */
    private String acceptFromEnvironment(String name) {
        String value = environment.get(name);
        lastException = value == null ? EC_IMP_ACCEPT : 0;
        return field(value == null ? " " : value);
    }

    /** ACCEPT FROM TIME: hhmmssnn (nn = hundredths of a second). */
    static String time(LocalDateTime now) {
        return now.format(DateTimeFormatter.ofPattern("HHmmss")) + String.format(Locale.ROOT, "%02d", now.getNano() / 10_000_000);
    }

    /** Store into ws-input PIC X(50). */
    private static String field(String value) {
        return Pic.x(value, INPUT_LENGTH);
    }
}
