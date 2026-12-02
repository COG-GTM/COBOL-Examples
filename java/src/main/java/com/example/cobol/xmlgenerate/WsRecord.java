package com.example.cobol.xmlgenerate;

import com.example.cobol.common.Pic;
import com.fasterxml.jackson.annotation.JsonAutoDetect;
import com.fasterxml.jackson.annotation.JsonAutoDetect.Visibility;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.fasterxml.jackson.dataformat.xml.annotation.JacksonXmlProperty;
import com.fasterxml.jackson.dataformat.xml.annotation.JacksonXmlRootElement;

/**
 * WS-RECORD of xml_generate.cbl. The Jackson XML mapping applies the NAME OF phrase, TYPE OF
 * ws-record-flag IS ATTRIBUTE and SUPPRESS WHEN SPACES (all-space fields map to null and are
 * left out). Trailing spaces are dropped from the element text, as XML GENERATE does.
 */
@JacksonXmlRootElement(localName = "ws-record")
@JsonPropertyOrder({"enabled", "name", "value", "ws-record-blank"})
@JsonInclude(JsonInclude.Include.NON_NULL)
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

    @JacksonXmlProperty(localName = "enabled", isAttribute = true)
    String xmlFlag() {
        return xmlText(flag);
    }

    @JacksonXmlProperty(localName = "name")
    String xmlName() {
        return xmlText(name);
    }

    @JacksonXmlProperty(localName = "value")
    String xmlValue() {
        return xmlText(value);
    }

    @JacksonXmlProperty(localName = "ws-record-blank")
    String xmlBlank() {
        return xmlText(blank);
    }

    /** DISPLAY ws-record: the group item is the concatenation of its fields (35 characters). */
    public String display() {
        return name + value + blank + flag;
    }

    static String xmlText(String field) {
        String text = field.replaceFirst(" +\\z", "");
        return text.isEmpty() ? null : text;
    }
}
