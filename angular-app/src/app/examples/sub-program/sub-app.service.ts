import { Injectable } from '@angular/core';
import { picX } from '../../lib/pic';

/** LINKAGE SECTION parameters: two PIC X(10) items. */
export interface LinkageItems {
  item1: string;
  item2: string;
}

export type CallMode = 'content' | 'reference';

const blank = () => ({ item1: picX('', 10), item2: picX('', 10) });

/**
 * The sub-app program as a shared service. Instance fields play the role of
 * WORKING-STORAGE (kept between calls until CANCEL); locals created inside
 * call() play the role of LOCAL-STORAGE (fresh on every call).
 */
@Injectable({ providedIn: 'root' })
export class SubAppService {
  private workingStorage = blank();

  /** CALL "sub-app" USING [BY CONTENT | BY REFERENCE] items. Returns the DISPLAY output. */
  call(items: LinkageItems, mode: CallMode): string[] {
    const linkage = mode === 'content' ? { ...items } : items;
    const localStorage = blank();
    const ws = this.workingStorage;
    const log = [
      `In sub program: ${linkage.item1} ${linkage.item2}`,
      'working-storage values at start:',
      `  ws-test-item-1: ${ws.item1}`,
      `  ws-test-item-2: ${ws.item2}`,
      'local-storage values at start:',
      `  ls-test-item-1: ${localStorage.item1}`,
      `  ls-test-item-2: ${localStorage.item2}`,
      'Moving linkage section values to ws and ls vars..',
    ];
    ws.item1 = localStorage.item1 = linkage.item1;
    ws.item2 = localStorage.item2 = linkage.item2;
    log.push('setting input variables to new value...');
    linkage.item1 = picX('replace1', 10);
    linkage.item2 = picX('replace2', 10);
    log.push(
      'working-storage values at end:',
      `  ws-test-item-1: ${ws.item1}`,
      `  ws-test-item-2: ${ws.item2}`,
      'local-storage values at end:',
      `  ls-test-item-1: ${localStorage.item1}`,
      `  ls-test-item-2: ${localStorage.item2}`,
      `Exit sub program: ${linkage.item1} ${linkage.item2}`,
    );
    return log;
  }

  /** CANCEL "sub-app": the next call starts with fresh WORKING-STORAGE. */
  cancel(): void {
    this.workingStorage = blank();
  }
}
