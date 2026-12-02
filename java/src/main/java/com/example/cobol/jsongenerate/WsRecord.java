package com.example.cobol.jsongenerate;

import com.example.cobol.common.Pic;
import com.fasterxml.jackson.annotation.JsonAutoDetect;
import com.fasterxml.jackson.annotation.JsonAutoDetect.Visibility;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.fasterxml.jackson.annotation.JsonRootName;

/**
 * WS-RECORD of json_generate.cbl. Fields hold the fixed-width PIC X values; the Jackson
 * properties apply the NAME OF phrase (unrenamed items keep their COBOL name) and JSON
 * GENERATE's rule of dropping trailing spaces while keeping at least one character.
 */
@JsonRootName("ws-record")
@JsonPropertyOrder({"name", "value", "ws-record-blank", "enabled"})
@JsonAutoDetect(getterVisibility = Visibility.NONE, isGetterVisibility = Visibility.NONE,
        fieldVisibility = Visibility.NONE)
public final class WsRecord {
    public static final String FLAG_ENABLED = "true";
    public static final String FLAG_DISABLED = "false";

    private String name = Pic.x("", 10);
    private String value = Pic.x("", 10);
    private String blank = Pic.x("", 10);
    private String flag = Pic.x(FLAG_DISABLED, 5);

    /** MOVE ... TO ws-record-name. */
    public void setName(String text) {
        name = Pic.x(text, 10);
    }

    /** MOVE ... TO ws-record-value. */
    public void setValue(String text) {
        value = Pic.x(text, 10);
    }

    /** MOVE ... TO ws-record-blank. */
    public void setBlank(String text) {
        blank = Pic.x(text, 10);
    }

    /** SET ws-record-flag-enabled / ws-record-flag-disabled TO TRUE. */
    public void setEnabled(boolean enabled) {
        flag = Pic.x(enabled ? FLAG_ENABLED : FLAG_DISABLED, 5);
    }

    public boolean isEnabled() {
        return flag.equals(Pic.x(FLAG_ENABLED, 5));
    }

    @JsonProperty("name")
    String jsonName() {
        return jsonText(name);
    }

    @JsonProperty("value")
    String jsonValue() {
        return jsonText(value);
    }

    @JsonProperty("ws-record-blank")
    String jsonBlank() {
        return jsonText(blank);
    }

    @JsonProperty("enabled")
    String jsonFlag() {
        return jsonText(flag);
    }

    /** DISPLAY ws-record: the group item is the concatenation of its fields (35 characters). */
    public String display() {
        return name + value + blank + flag;
    }

    static String jsonText(String field) {
        String text = field.replaceFirst(" +\\z", "");
        if (text.isEmpty()) {
            return " ";
        }
        // libjson-c copies the trimmed field as a C string, so it ends at the first NUL.
        int nul = text.indexOf('\0');
        return nul < 0 ? text : text.substring(0, nul);
    }
}
