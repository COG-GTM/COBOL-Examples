import { commandLine } from '../../cobol/commandLine.ts'
import { picX } from '../../cobol/fields.ts'

/** read_cmd_line_args.cbl: ACCEPT ws-cmd-args PIC X(256) FROM COMMAND-LINE. */
export function runReadCmdLineArgs(args: string[]): string[] {
  const cmdArgs = picX(commandLine(args), 256)
  const lines = [' ', "Pass arg '--test' for special message", `Full command line args: ${cmdArgs}`]
  // INSPECT FUNCTION LOWER-CASE(ws-cmd-args) TALLYING ... FOR ALL "--test"
  if (cmdArgs.toLowerCase().includes('--test')) lines.push("You entered the '--test' cmd arg!")
  lines.push(' ')
  return lines
}

/** read_specific_cmd_line_args.cbl: each ARGUMENT-VALUE into ws-cmd-args PIC X(99). */
export function runReadSpecificCmdLineArgs(args: string[]): string[] {
  return args.map((arg) => picX(arg, 99))
}
