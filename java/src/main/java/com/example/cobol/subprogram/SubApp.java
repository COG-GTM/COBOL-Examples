package com.example.cobol.subprogram;

import com.example.cobol.common.Cobol;
import java.io.PrintStream;

/**
 * Port of sub_program/sub.cbl ("sub-app"). WORKING-STORAGE items are instance fields, so they keep
 * their values across calls on the same instance; CANCEL is modelled by discarding the instance
 * (see {@link MainApp}). LOCAL-STORAGE items are locals of {@link #call}, fresh on every call. The
 * LINKAGE SECTION items are the {@link PicX} parameters.
 */
public final class SubApp {
    private final PrintStream out;
    private final PicX wsTestItem1 = new PicX(10);
    private final PicX wsTestItem2 = new PicX(10);

    public SubApp(PrintStream out) {
        this.out = out;
    }

    /** PROCEDURE DIVISION USING l-test-item-1 l-test-item-2. */
    public void call(PicX lTestItem1, PicX lTestItem2) {
        PicX lsTestItem1 = new PicX(10);
        PicX lsTestItem2 = new PicX(10);

        Cobol.display(out, "In sub program: ", lTestItem1.get(), " ", lTestItem2.get());
        Cobol.display(out, " ");
        Cobol.display(out, "working-storage values at start:");
        Cobol.display(out, "ws-test-item-1: ", wsTestItem1.get());
        Cobol.display(out, "ws-test-item-2: ", wsTestItem2.get());
        Cobol.display(out, " ");
        Cobol.display(out, "local-storage values at start:");
        Cobol.display(out, "ls-test-item-1: ", lsTestItem1.get());
        Cobol.display(out, "ls-test-item-2: ", lsTestItem2.get());
        Cobol.display(out, " ");
        Cobol.display(out, "Moving linkage section values to ws and ls vars..");

        wsTestItem1.set(lTestItem1.get());
        wsTestItem2.set(lTestItem2.get());
        lsTestItem1.set(lTestItem1.get());
        lsTestItem2.set(lTestItem2.get());

        Cobol.display(out, "setting input variables to new value...");
        lTestItem1.set("replace1");
        lTestItem2.set("replace2");

        Cobol.display(out, " ");
        Cobol.display(out, "working-storage values at end:");
        Cobol.display(out, "ws-test-item-1: ", wsTestItem1.get());
        Cobol.display(out, "ws-test-item-2: ", wsTestItem2.get());
        Cobol.display(out, " ");
        Cobol.display(out, "local-storage values at end:");
        Cobol.display(out, "ls-test-item-1: ", lsTestItem1.get());
        Cobol.display(out, "ls-test-item-2: ", lsTestItem2.get());
        Cobol.display(out, " ");
        Cobol.display(out, "Exit sub program: ", lTestItem1.get(), " ", lTestItem2.get());
    }
}
