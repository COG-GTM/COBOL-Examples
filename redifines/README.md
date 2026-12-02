# REDEFINES Example


```REDEFINES``` does as the name suggests. It redefines a previous variable's declaration to something new. The data's 
memory location does not change and is shared between the original variable and the redefined ones. This can be used to 
display or interpret data different ways.


**Basic example of syntax**

```
       01  ws-customer.
           05  ws-customer-name.
               10  ws-customer-first-name      pic x(10).
               10  ws-customer-last-name       pic x(20).
           05  ws-corp-name redefines ws-customer-name pic x(30).
```


```redefines.cbl``` demonstrates a couple of examples of using ```REDEFINES```.


**Example of program output:**

```
 
1. Person record with first/last name entered.
2. Corp record with corp name entered.
3. Person record with corp name entered.
 
Displaying fake customer data:
------------------------------
 
Customer Type: PERSON
First Name: test-first
Last Name: test-last           
Address: 
123 fake st         
NV, 12345
------------------------------
 
Customer Type: CORP
Company name: no-name corp                  
Address: 
567 real st         
NY, 11795
------------------------------
 
Customer Type: PERSON
First Name: SET CORP V
Last Name: ALUE                
Address: 
890 what st         
MA, 09345
------------------------------
 
 
Redefines with different variable types:
----------------------------------------
Value entered in ws-data-disp-value: ABC123
ws-data-disp-value x(10): ABC123    
ws-data-comp-value comp-2: 6.041250258948924E-154
 
----------------------------------------
Value entered in ws-data-comp-value: 12345.63
ws-data-disp-value x(10): =
ף��@  
ws-data-comp-value comp-2: 12345.63
 
```



## Java equivalent

Package `com.example.cobol.redefines` in [`java/`](../java):

| Class | Role |
|---|---|
| `RedefinesExample` | Port of `redefines.cbl` (`main`) |
| `CustomerRecord` | One `ws-customer` occurrence: a 58-byte `byte[]` with views for every field |
| `DataTypeRecord` | One `ws-diff-data-types` occurrence: an 11-byte `byte[]` with the `pic x(10)` and `comp-2` views |

Run: `cd java && mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.redefines.RedefinesExample`

Test: `RedefinesExampleTest` compares stdout byte for byte with `java/src/test/resources/golden/redefines/redefines.txt` and unit-tests the shared-storage views.

**COBOL to Java mapping**

| COBOL | Java |
|---|---|
| Group item storage | `byte[]` field in a view class, offsets as constants |
| `ws-corp-name redefines ws-customer-name` | `corpName()` / `setCorpName()` read and write bytes 1-30, the same bytes as `firstName()` (1-10) and `lastName()` (11-30) |
| `ws-data-comp-value redefines ws-data-disp-value comp-2` | `compValue()` / `setCompValue()` read and write the first 8 bytes of the `pic x(10)` area as a little-endian `double` (`ByteBuffer`) |
| `88` level `set ... to true` / `if ...` | `setType(char)`, `isPerson()`, `isCorp()` |
| `occurs ... depending on` | `List<CustomerRecord>` |
| `DISPLAY` of a `comp-2` | `Pic.comp2(double)` |

**Behaviour differences:** none in output. The raw bytes of the `comp-2` value are written to stdout unchanged, as GnuCOBOL does. The byte order is fixed to little-endian (GnuCOBOL on x86-64), so the output is the same on every platform.
