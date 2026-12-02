package com.example.cobol.common;

import java.math.BigDecimal;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * FUNCTION NUMVAL as implemented by GnuCOBOL 3.1.2: optional leading or trailing +/- sign, decimal
 * point, surrounding spaces, trailing upper-case CR or DB. CR/DB only make the value negative when
 * at least one space follows them (as in a space-padded field); lower-case cr/db and any other text
 * are invalid and yield zero.
 */
public final class Numval {
    private static final Pattern LEADING = Pattern.compile("([+-]?)\\s*(\\d*\\.?\\d*)");
    private static final Pattern TRAILING =
            Pattern.compile("(\\d*\\.?\\d*)\\s*([+-]|CR|DB)?");

    private Numval() {
    }

    /** Returns true when {@code text} is a valid NUMVAL argument. */
    public static boolean isValid(String text) {
        return parse(text) != null;
    }

    /** NUMVAL semantics; invalid input returns zero as GnuCOBOL does. */
    public static BigDecimal numval(String text) {
        BigDecimal v = parse(text);
        return v == null ? BigDecimal.ZERO : v;
    }

    private static BigDecimal parse(String text) {
        String s = text == null ? "" : text.strip();
        Matcher m = LEADING.matcher(s);
        if (m.matches() && hasDigit(m.group(2))) {
            BigDecimal v = new BigDecimal(normalize(m.group(2)));
            return "-".equals(m.group(1)) ? v.negate() : v;
        }
        m = TRAILING.matcher(s);
        if (m.matches() && hasDigit(m.group(1))) {
            BigDecimal v = new BigDecimal(normalize(m.group(1)));
            String sign = m.group(2) == null ? "" : m.group(2);
            boolean credit = sign.equals("CR") || sign.equals("DB");
            boolean negative = sign.equals("-") || credit && text.length() > text.stripTrailing().length();
            return negative ? v.negate() : v;
        }
        return null;
    }

    private static boolean hasDigit(String s) {
        return s.chars().anyMatch(Character::isDigit);
    }

    private static String normalize(String s) {
        String n = s.startsWith(".") ? "0" + s : s;
        return n.endsWith(".") ? n + "0" : n;
    }
}
