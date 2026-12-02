import { picX } from '../../cobol/fields.ts'

const FIELD = 10

/** WORKING-STORAGE of sub-app: kept between calls until the program is CANCELed. */
export interface SubAppStorage {
  ws1: string
  ws2: string
}

/** Fresh WORKING-STORAGE, as after the first load or a CANCEL. */
export const INITIAL_STORAGE: SubAppStorage = { ws1: picX('', FIELD), ws2: picX('', FIELD) }

export interface SubAppResult {
  lines: string[]
  /** WORKING-STORAGE after the call. */
  storage: SubAppStorage
  /** LINKAGE items after the call; only a BY REFERENCE caller sees these. */
  linkage: [string, string]
}

/** One CALL "sub-app" USING l-test-item-1 l-test-item-2 (sub.cbl). */
export function callSubApp(storage: SubAppStorage, item1: string, item2: string): SubAppResult {
  const l1 = picX(item1, FIELD)
  const l2 = picX(item2, FIELD)
  // LOCAL-STORAGE is allocated fresh on every call.
  const ls = { ls1: picX('', FIELD), ls2: picX('', FIELD) }
  const lines = [
    `In sub program: ${l1} ${l2}`,
    ' ',
    'working-storage values at start:',
    `ws-test-item-1: ${storage.ws1}`,
    `ws-test-item-2: ${storage.ws2}`,
    ' ',
    'local-storage values at start:',
    `ls-test-item-1: ${ls.ls1}`,
    `ls-test-item-2: ${ls.ls2}`,
    ' ',
    'Moving linkage section values to ws and ls vars..',
  ]
  const after = { ws1: l1, ws2: l2 }
  ls.ls1 = l1
  ls.ls2 = l2
  lines.push('setting input variables to new value...')
  const linkage: [string, string] = [picX('replace1', FIELD), picX('replace2', FIELD)]
  lines.push(
    ' ',
    'working-storage values at end:',
    `ws-test-item-1: ${after.ws1}`,
    `ws-test-item-2: ${after.ws2}`,
    ' ',
    'local-storage values at end:',
    `ls-test-item-1: ${ls.ls1}`,
    `ls-test-item-2: ${ls.ls2}`,
    ' ',
    `Exit sub program: ${linkage[0]} ${linkage[1]}`,
  )
  return { lines, storage: after, linkage }
}

/** The display-message paragraph of main_app.cbl. */
export function displayMessage(item1: string, item2: string): string[] {
  return [' ', '-----------------------------------------------', `Main app: ${item1}${item2}`]
}

/** The whole main_app.cbl run; input1 and input2 replace the two ACCEPTs (PIC X(10)). */
export function runMainApp(input1: string, input2: string): string[] {
  let item1 = picX(input1, FIELD)
  let item2 = picX(input2, FIELD)
  const lines = [' ', `Enter value for #1: ${input1}`, `Enter value for #2: ${input2}`]
  lines.push(...displayMessage(item1, item2))

  lines.push('Calling sub program by content:')
  const first = callSubApp(INITIAL_STORAGE, item1, item2)
  lines.push(...first.lines, ...displayMessage(item1, item2))

  lines.push(
    'Second call of sub program should retain WS values.',
    'Calling sub program by reference:',
  )
  const second = callSubApp(first.storage, item1, item2)
  ;[item1, item2] = second.linkage
  lines.push(...second.lines, ...displayMessage(item1, item2))

  lines.push('Cancelling sub program', 'Calling sub program. WS values should be reset:')
  const third = callSubApp(INITIAL_STORAGE, item1, item2)
  ;[item1, item2] = third.linkage
  lines.push(...third.lines, ...displayMessage(item1, item2))
  return lines
}
