package com.example.cobol.common;

import java.math.BigDecimal;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** FUNCTION NUMVAL: converts a numeric string (optional leading/trailing sign, CR/DB) to BigDecimal. */
public final class Numval {
    private static final Pattern LEADING = Pattern.compile("([+-]?)\\s*(\\d*\\.?\\d*)");
    private static final Pattern TRAILING =
            Pattern.compile("(\\d*\\.?\\d*)\\s*([+-]|CR|DB)?", Pattern.CASE_INSENSITIVE);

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
            String sign = m.group(2) == null ? "" : m.group(2).toUpperCase();
            return sign.equals("-") || sign.equals("CR") || sign.equals("DB") ? v.negate() : v;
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
