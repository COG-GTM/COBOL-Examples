package com.example.cobol.unstring;

import java.util.ArrayList;
import java.util.List;

/**
 * The UNSTRING statement: splits {@code source}, starting at a 1-based POINTER, at the first
 * matching delimiter into up to {@code receivers} fields.
 *
 * <p>Semantics follow GnuCOBOL: delimiters are tried in declaration order at each position; an
 * {@code ALL} delimiter also consumes immediately repeated occurrences of itself; a field that
 * reaches the end of the source has no delimiter (DELIMITER IN receives spaces). Receivers not
 * reached are left untouched by the caller. OVERFLOW is raised when the pointer starts outside the
 * source, or when every receiver was used and source characters remain. At least one delimiter is
 * required: UNSTRING without DELIMITED BY (split by receiver width) is not modelled.
 */
public final class Unstring {

    /** One {@code DELIMITED BY [ALL] value} operand. */
    public record Delimiter(String value, boolean all) {
        public Delimiter {
            if (value.isEmpty()) {
                throw new IllegalArgumentException("delimiter must not be empty");
            }
        }

        public static Delimiter of(String value) {
            return new Delimiter(value, false);
        }

        public static Delimiter all(String value) {
            return new Delimiter(value, true);
        }
    }

    /**
     * Data for one receiver: the characters to MOVE into the INTO field, the DELIMITER IN value
     * ({@code ""} when the end of the source was reached) and the COUNT IN value.
     */
    public record Field(String text, String delimiter, int count) {
    }

    /**
     * Outcome of one UNSTRING: the filled fields (their number is the TALLYING increment), the
     * updated POINTER and whether ON OVERFLOW applies.
     */
    public record Result(List<Field> fields, int pointer, boolean overflow) {
        public int tally() {
            return fields.size();
        }
    }

    private Unstring() {
    }

    /** UNSTRING without a POINTER phrase (starts at position 1). */
    public static Result unstring(String source, List<Delimiter> delimiters, int receivers) {
        return unstring(source, delimiters, 1, receivers);
    }

    public static Result unstring(String source, List<Delimiter> delimiters, int pointer, int receivers) {
        if (delimiters.isEmpty()) {
            throw new IllegalArgumentException("UNSTRING without DELIMITED BY splits by receiver size; not supported");
        }
        int length = source.length();
        List<Field> fields = new ArrayList<>();
        if (pointer < 1 || pointer > length) {
            return new Result(fields, pointer, true);
        }
        int pos = pointer - 1;
        while (fields.size() < receivers && pos < length) {
            int start = pos;
            Delimiter found = null;
            while (pos < length && (found = match(source, pos, delimiters)) == null) {
                pos++;
            }
            String text = source.substring(start, pos);
            if (found == null) {
                fields.add(new Field(text, "", text.length()));
                break;
            }
            pos += found.value().length();
            if (found.all()) {
                while (source.startsWith(found.value(), pos)) {
                    pos += found.value().length();
                }
            }
            fields.add(new Field(text, found.value(), text.length()));
        }
        return new Result(List.copyOf(fields), pos + 1, pos < length);
    }

    private static Delimiter match(String source, int pos, List<Delimiter> delimiters) {
        for (Delimiter d : delimiters) {
            if (source.startsWith(d.value(), pos)) {
                return d;
            }
        }
        return null;
    }
}
