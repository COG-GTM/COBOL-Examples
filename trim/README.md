# Intrinsic TRIM Function Example

The intrinsic ```TRIM``` function trims spaces from the string passed as a parameter. By default, it will trim 
both leading and trailing spaces. You can specify to only trim the leading or trailing spaces by also 
passing ```leading``` or ```trailing``` as a parameter.


Examples:

```function trim(ws-variable)```

```function trim(ws-variable leading)```

```function trim(ws-variable trailing)```

```function trim("  string literal  ")```




If you do not want to have to type ```function``` every time use an intrinsic function, you can add ```function all instrinsic``` 
to your ```repository``` paragraph in the ```configuration section```. 

Example:
```
       environment division. 
       
       configuration section.
       repository.
           function all intrinsic.      
```




```trim.cbl``` demonstrates a couple of examples of using the ```trim``` function.


**Example of program output:**

```
--    hello world               --                                                                                                       
--hello world--
--hello world               --
--    hello world--
******************************
    hello world               
******************************
hello world                   
******************************
hello world                   
******************************
    hello world               
--    String literal    --
--String literal--
--String literal   --
--   String literal--

```




## Java equivalent

Ported in `java/src/main/java/com/example/cobol/trim/`:

| Class | Purpose |
|---|---|
| `TrimExample` | Port of `trim.cbl`; prints the same output |
| `TrimFunction` | `FUNCTION TRIM` with `Mode.BOTH` / `LEADING` / `TRAILING` |

Run it from `java/`:

```
mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.trim.TrimExample
```

| COBOL | Java |
|---|---|
| `pic x(30) value "..."`, `move ... to ws-test-string-2` | `Pic.x(value, 30)` (pad with spaces or truncate to 30) |
| `function trim(x)` | `TrimFunction.trim(x)` |
| `function trim(x leading)` / `trailing` | `TrimFunction.trim(x, LEADING)` / `trim(x, TRAILING)` |
| `display a b c` | `Cobol.display(out, a, b, c)` |

Differences: none in output. `TrimFunction` removes only spaces, like GnuCOBOL. `String.strip()`
would also remove tabs and other whitespace, so the port does not use it.

`TrimExampleTest` compares the output with `java/src/test/resources/golden/trim/trim.txt`.
