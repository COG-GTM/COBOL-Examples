import { INITIAL_STORAGE, callSubApp, runMainApp } from './logic.ts'

describe('sub_program', () => {
  it('prints what main_app.cbl + sub.cbl print for "hello" / "world"', () => {
    // cobc -x main_app.cbl sub.cbl; input echoed after each prompt as on a terminal.
    expect(runMainApp('hello', 'world')).toEqual([
      ' ',
      'Enter value for #1: hello',
      'Enter value for #2: world',
      ' ',
      '-----------------------------------------------',
      'Main app: hello     world     ',
      'Calling sub program by content:',
      'In sub program: hello      world     ',
      ' ',
      'working-storage values at start:',
      'ws-test-item-1:           ',
      'ws-test-item-2:           ',
      ' ',
      'local-storage values at start:',
      'ls-test-item-1:           ',
      'ls-test-item-2:           ',
      ' ',
      'Moving linkage section values to ws and ls vars..',
      'setting input variables to new value...',
      ' ',
      'working-storage values at end:',
      'ws-test-item-1: hello     ',
      'ws-test-item-2: world     ',
      ' ',
      'local-storage values at end:',
      'ls-test-item-1: hello     ',
      'ls-test-item-2: world     ',
      ' ',
      'Exit sub program: replace1   replace2  ',
      ' ',
      '-----------------------------------------------',
      'Main app: hello     world     ',
      'Second call of sub program should retain WS values.',
      'Calling sub program by reference:',
      'In sub program: hello      world     ',
      ' ',
      'working-storage values at start:',
      'ws-test-item-1: hello     ',
      'ws-test-item-2: world     ',
      ' ',
      'local-storage values at start:',
      'ls-test-item-1:           ',
      'ls-test-item-2:           ',
      ' ',
      'Moving linkage section values to ws and ls vars..',
      'setting input variables to new value...',
      ' ',
      'working-storage values at end:',
      'ws-test-item-1: hello     ',
      'ws-test-item-2: world     ',
      ' ',
      'local-storage values at end:',
      'ls-test-item-1: hello     ',
      'ls-test-item-2: world     ',
      ' ',
      'Exit sub program: replace1   replace2  ',
      ' ',
      '-----------------------------------------------',
      'Main app: replace1  replace2  ',
      'Cancelling sub program',
      'Calling sub program. WS values should be reset:',
      'In sub program: replace1   replace2  ',
      ' ',
      'working-storage values at start:',
      'ws-test-item-1:           ',
      'ws-test-item-2:           ',
      ' ',
      'local-storage values at start:',
      'ls-test-item-1:           ',
      'ls-test-item-2:           ',
      ' ',
      'Moving linkage section values to ws and ls vars..',
      'setting input variables to new value...',
      ' ',
      'working-storage values at end:',
      'ws-test-item-1: replace1  ',
      'ws-test-item-2: replace2  ',
      ' ',
      'local-storage values at end:',
      'ls-test-item-1: replace1  ',
      'ls-test-item-2: replace2  ',
      ' ',
      'Exit sub program: replace1   replace2  ',
      ' ',
      '-----------------------------------------------',
      'Main app: replace1  replace2  ',
    ])
  })

  it('truncates input to PIC X(10)', () => {
    const lines = runMainApp('abcdefghijklmnop', 'xy')
    expect(lines).toContain('Main app: abcdefghijxy        ')
    expect(lines).toContain('In sub program: abcdefghij xy        ')
  })

  it('keeps WORKING-STORAGE between calls and starts LOCAL-STORAGE fresh', () => {
    const first = callSubApp(INITIAL_STORAGE, 'a', 'b')
    const second = callSubApp(first.storage, 'c', 'd')
    expect(second.lines).toContain('ws-test-item-1: a         ')
    expect(second.lines).toContain('ls-test-item-1:           ')
    expect(second.storage).toEqual({ ws1: 'c         ', ws2: 'd         ' })
    expect(second.linkage).toEqual(['replace1  ', 'replace2  '])
  })
})
