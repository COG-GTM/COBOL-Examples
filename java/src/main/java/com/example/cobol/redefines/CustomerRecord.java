package com.example.cobol.redefines;

import com.example.cobol.common.Pic;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * One {@code ws-customer} occurrence: 58 bytes of storage with named views over it.
 *
 * <pre>
 * offset  len  item
 *      0    1  ws-customer-type        pic 9
 *      1   10  ws-customer-first-name  pic x(10)  \ ws-customer-name
 *     11   20  ws-customer-last-name   pic x(20)  /   (redefined by ws-corp-name pic x(30))
 *     31   20  ws-street-address       pic x(20)
 *     51    2  ws-state                pic xx
 *     53    5  ws-zip-code             pic 9(5)
 * </pre>
 *
 * {@link #firstName()}, {@link #lastName()} and {@link #corpName()} read the same bytes, so writing
 * the corporate name changes what the first/last name views return, exactly like REDEFINES.
 */
public final class CustomerRecord {
    public static final int LENGTH = 58;

    private static final int TYPE = 0;
    private static final int FIRST_NAME = 1;
    private static final int FIRST_NAME_LEN = 10;
    private static final int LAST_NAME = 11;
    private static final int LAST_NAME_LEN = 20;
    private static final int CORP_NAME = 1;
    private static final int CORP_NAME_LEN = 30;
    private static final int STREET = 31;
    private static final int STREET_LEN = 20;
    private static final int STATE = 51;
    private static final int STATE_LEN = 2;
    private static final int ZIP = 53;
    private static final int ZIP_LEN = 5;

    public static final char TYPE_PERSON = '1';
    public static final char TYPE_CORP = '2';

    private final byte[] storage = new byte[LENGTH];

    public CustomerRecord() {
        Arrays.fill(storage, (byte) ' ');
        put(TYPE, 1, "0");
        put(ZIP, ZIP_LEN, Pic.nine(0, ZIP_LEN));
    }

    /** SET ws-customer-type-person / ws-customer-type-corp TO TRUE. */
    public void setType(char type) {
        storage[TYPE] = (byte) type;
    }

    public boolean isPerson() {
        return storage[TYPE] == TYPE_PERSON;
    }

    public boolean isCorp() {
        return storage[TYPE] == TYPE_CORP;
    }

    public void setFirstName(String value) {
        put(FIRST_NAME, FIRST_NAME_LEN, value);
    }

    public void setLastName(String value) {
        put(LAST_NAME, LAST_NAME_LEN, value);
    }

    public void setCorpName(String value) {
        put(CORP_NAME, CORP_NAME_LEN, value);
    }

    public void setStreetAddress(String value) {
        put(STREET, STREET_LEN, value);
    }

    public void setState(String value) {
        put(STATE, STATE_LEN, value);
    }

    public void setZipCode(long value) {
        put(ZIP, ZIP_LEN, Pic.nine(value, ZIP_LEN));
    }

    public String firstName() {
        return get(FIRST_NAME, FIRST_NAME_LEN);
    }

    public String lastName() {
        return get(LAST_NAME, LAST_NAME_LEN);
    }

    public String corpName() {
        return get(CORP_NAME, CORP_NAME_LEN);
    }

    public String streetAddress() {
        return get(STREET, STREET_LEN);
    }

    public String state() {
        return get(STATE, STATE_LEN);
    }

    public String zipCode() {
        return get(ZIP, ZIP_LEN);
    }

    /** The raw 58 bytes (a copy), i.e. the group item {@code ws-customer}. */
    public byte[] bytes() {
        return storage.clone();
    }

    private void put(int offset, int length, String value) {
        byte[] b = Pic.x(value, length).getBytes(StandardCharsets.ISO_8859_1);
        System.arraycopy(b, 0, storage, offset, length);
    }

    private String get(int offset, int length) {
        return new String(storage, offset, length, StandardCharsets.ISO_8859_1);
    }
}
