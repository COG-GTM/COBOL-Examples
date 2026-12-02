package com.example.cobol.redefines;

import com.example.cobol.common.Pic;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** Port of redifines/redefines.cbl. */
public final class RedefinesExample {
    private final PrintStream out;
    private final List<CustomerRecord> customers = new ArrayList<>();
    private final DataTypeRecord[] dataTypes = {new DataTypeRecord(), new DataTypeRecord()};

    public RedefinesExample(PrintStream out) {
        this.out = out;
    }

    public static void main(String[] args) {
        new RedefinesExample(System.out).run();
    }

    public void run() {
        setupTestData();
        displayCustomerData();
        setupSecondTestData();
        displaySecondTestData();
    }

    private void setupTestData() {
        customers.clear();
        display(" ");
        display("1. Person record with first/last name entered.");
        CustomerRecord c1 = new CustomerRecord();
        c1.setType(CustomerRecord.TYPE_PERSON);
        c1.setFirstName("test-first");
        c1.setLastName("test-last");
        c1.setStreetAddress("123 fake st");
        c1.setState("NV");
        c1.setZipCode(12345);
        customers.add(c1);

        display("2. Corp record with corp name entered.");
        CustomerRecord c2 = new CustomerRecord();
        c2.setType(CustomerRecord.TYPE_CORP);
        c2.setCorpName("no-name corp");
        c2.setStreetAddress("567 real st");
        c2.setState("NY");
        c2.setZipCode(11795);
        customers.add(c2);

        display("3. Person record with corp name entered.");
        CustomerRecord c3 = new CustomerRecord();
        c3.setType(CustomerRecord.TYPE_PERSON);
        c3.setCorpName("SET CORP VALUE");
        c3.setStreetAddress("890 what st");
        c3.setState("MA");
        c3.setZipCode(9345);
        customers.add(c3);
    }

    private void displayCustomerData() {
        display(" ");
        display("Displaying fake customer data:");
        display("------------------------------");
        display(" ");
        for (CustomerRecord c : customers) {
            if (c.isPerson()) {
                display("Customer Type: PERSON");
                display("First Name: ", c.firstName());
                display("Last Name: ", c.lastName());
            } else {
                display("Customer Type: CORP");
                display("Company name: ", c.corpName());
            }
            display("Address: ");
            display(c.streetAddress());
            display(c.state(), ", ", c.zipCode());
            display("------------------------------");
            display(" ");
        }
    }

    private void setupSecondTestData() {
        dataTypes[0].setType(DataTypeRecord.DISPLAY_TYPE);
        dataTypes[0].setDisplayValue("ABC123");
        dataTypes[1].setType(DataTypeRecord.COMP_TYPE);
        dataTypes[1].setCompValue(12345.63);
    }

    private void displaySecondTestData() {
        display(" ");
        display("Redefines with different variable types:");
        display("----------------------------------------");
        display("Value entered in ws-data-disp-value: ABC123");
        display("ws-data-disp-value x(10): ", dataTypes[0].displayValue());
        display("ws-data-comp-value comp-2: ", Pic.comp2(dataTypes[0].compValue()));
        display(" ");
        display("----------------------------------------");
        display("Value entered in ws-data-comp-value: 12345.63");
        display("ws-data-disp-value x(10): ", dataTypes[1].displayValue());
        display("ws-data-comp-value comp-2: ", Pic.comp2(dataTypes[1].compValue()));
        display(" ");
    }

    /** DISPLAY with items that are either text or raw storage bytes (written unchanged). */
    private void display(Object... items) {
        ByteArrayOutputStream line = new ByteArrayOutputStream();
        for (Object item : items) {
            line.writeBytes(item instanceof byte[] b ? b : item.toString().getBytes(StandardCharsets.ISO_8859_1));
        }
        line.write('\n');
        out.write(line.toByteArray(), 0, line.size());
        out.flush();
    }
}
