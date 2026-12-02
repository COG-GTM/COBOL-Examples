# XML GENERATE Example


To run this example, you need to have [libxml2](https://github.com/GNOME/libxml2) installed on your system 
and enabled during the configuration process of builing the GnuCOBOL compiler. 


Configuring GnuCOBOL compilation with the XML library is done by adding the following flag: ```./configure --with-xml2```


After configured, you will need to also run ```make``` ```make install``` to rebuid and reinstall GnuCOBOL with the new library.


If successful, ```cobcrun --info``` should display:
```XML library              : libxml2, version 2.9.3```


**Example output of program:**
```
XML document successfully generated.
Generated xml for record: Test Name Test Value          true 
----------------------------
<?xml version="1.0"?>
<ws-record enabled="true"><name>Test Name</name><value>Test Value</value></ws-record>
----------------------------
XML output character count: 0107
Done.
```


## Java equivalent

Java port in [`java/`](../java): package `com.example.cobol.xmlgenerate`.

| Class | Purpose |
|---|---|
| `XmlGenerateExample` | Port of `xml_generate.cbl`: builds the record, runs `XML GENERATE` via Jackson XML, prints the same report |
| `WsRecord` | `ws-record` with its four `PIC X` fields and the `ws-record-flag` 88 levels, annotated for Jackson XML |

Run it (no libxml2 needed):

```
cd java
mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.xmlgenerate.XmlGenerateExample
```

Tests: `XmlGenerateExampleTest` compares stdout byte for byte with
`java/src/test/resources/golden/xmlgenerate/xml_generate.txt` (generated with GnuCOBOL 3.1.2 + libxml2),
and checks escaping, `SUPPRESS WHEN SPACES` and the overflow exception against GnuCOBOL results.

| COBOL | Java |
|---|---|
| `01 ws-record` / `05 ... pic x(n)` | `WsRecord` fields padded/truncated with `Pic.x(value, n)` |
| `88 ws-record-flag-enabled` / `set ... to true` | `WsRecord.setEnabled(boolean)`, `isEnabled()` |
| `xml generate ws-xml-output from ws-record` | `XmlMapper` with `@JacksonXmlRootElement(localName = "ws-record")` |
| `with xml-declaration` | `XmlGenerateExample.XML_DECLARATION` (`<?xml version="1.0"?>` + newline, as libxml2 writes it) |
| `name of ws-record-name is "name", ...` | `@JacksonXmlProperty(localName = "name")` etc. |
| `type of ws-record-flag is attribute` | `@JacksonXmlProperty(isAttribute = true)` |
| libxml2 escaping (`&amp; &lt; &gt; &quot; &#13;`, plus `&#10; &#9;` in attributes) | Woodstox `EscapingWriterFactory` (`Libxml2Escapes`) |
| `suppress when spaces` | all-space fields map to `null` with `@JsonInclude(NON_NULL)`; trailing spaces are dropped |
| `count in ws-xml-char-count` (`pic 9(4)`) | `Generated.count()`, displayed with `Pic.nine(count, 4)` |
| `ws-xml-output pic x(256)` | `Generated.output()`, padded to 256; `function trim` = `Cobol.trim` |
| `on exception` / `XML-CODE` | `Generated.onException()` / `xmlCode()`: 400 when the document plus libxml2's final newline is longer than the receiver; `COUNT IN` then includes that newline unless the truncated text ends in a newline (as GnuCOBOL) |
| `display ws-record` | `WsRecord.display()` (35-character group item) |

Behaviour differences:

* GnuCOBOL 3.1.2 runs both the `on exception` and `not on exception` branches when the receiver is too
  small; the Java port runs only the exception branch. The example program stops in that branch, so
  its output is the same.
* Characters that XML does not allow (for example `X"01"`) are written as is. GnuCOBOL writes such a
  field as a `hex.<name>` element holding its hex digits and sets `XML-CODE` 417.
