# JSON GENERATE Example


To run this example, you need to have [libjson-c](https://github.com/json-c/json-c) installed on your system
and enabled during the configuration process of builing the GnuCOBOL 
compiler. 

Note: You may have to ```sudo ldconfig``` after making and installing the libjson-c library for the GnuCOBOL build script to pick it up.

Configuring GnuCOBOL compilation with the JSON library is done by adding the following flag:
```./configure --with-json```

After configured, you will need to also run ```make``` ```make install``` to rebuid and reinstall GnuCOBOL with the new library.

If successful, ```cobcrun --info``` should display:
```JSON library             : json-c, version 0.15.99```


**Example output of program:**
```
JSON document successfully generated.
Generated JSON for record: Test Name Test Value          true 
----------------------------
{"ws-record":{"name":"Test Name","value":"Test Value","ws-record-blank":" ","enabled":"true"}}
----------------------------
JSON output character count: 0094
Done.
```


## Java equivalent

Java port in [`java/`](../java): package `com.example.cobol.jsongenerate`.

| Class | Purpose |
|---|---|
| `JsonGenerateExample` | Port of `json_generate.cbl`: builds the record, runs `JSON GENERATE` via Jackson, prints the same report |
| `WsRecord` | `ws-record` with its four `PIC X` fields and the `ws-record-flag` 88 levels, annotated for Jackson |

Run it (no libjson-c needed):

```
cd java
mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.jsongenerate.JsonGenerateExample
```

Tests: `JsonGenerateExampleTest` compares stdout byte for byte with
`java/src/test/resources/golden/jsongenerate/json_generate.txt` (the output shown above).

| COBOL | Java |
|---|---|
| `01 ws-record` / `05 ... pic x(n)` | `WsRecord` fields padded/truncated with `Pic.x(value, n)` |
| `88 ws-record-flag-enabled` / `set ... to true` | `WsRecord.setEnabled(boolean)`, `isEnabled()` |
| `json generate ws-json-output from ws-record` | `ObjectMapper` with `WRAP_ROOT_VALUE` and `@JsonRootName("ws-record")` |
| `name of ws-record-name is "name", ...` | `@JsonProperty("name")` etc.; unrenamed `ws-record-blank` keeps its COBOL name |
| Trailing spaces removed, at least one character kept | `WsRecord.jsonText` (`"ws-record-blank":" "`) |
| `count in ws-json-char-count` (`pic 9(4)`) | `Generated.count()`, displayed with `Pic.nine(count, 4)` |
| `ws-json-output pic x(256)` | `Generated.output()`, padded to 256; `function trim` = `Cobol.trim` |
| libjson-c escaping (`/` written as `\/`) | `ObjectMapper` with custom `CharacterEscapes` |
| `on exception` / `JSON-CODE` | `Generated.onException()` / `jsonCode()`, set when the document is longer than the receiver |
| `display ws-record` | `WsRecord.display()` (35-character group item) |

Behaviour differences:

* The `JSON-CODE` value for an overflowing receiver (1) is not verified against GnuCOBOL, which could
  not be built with libjson-c here. The successful path matches the documented output exactly.
