import { DEFAULT_KEYMAP } from './keymap';

export class HotkeyManager {
  private bindings: Map<string, () => void> = new Map();
  private enabled = true;

  constructor() {}

  bind(actionId: string, handler: () => void): void {
    this.bindings.set(actionId, handler);
  }

  unbind(actionId: string): void {
    this.bindings.delete(actionId);
  }

  attach(target: HTMLElement | Window): () => void {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!this.enabled) return;

      const targetEl = event.target as HTMLElement;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          (targetEl as HTMLElement).isContentEditable)
      ) {
        return;
      }

      for (const [keyCombo, entry] of Object.entries(DEFAULT_KEYMAP)) {
        const parts = keyCombo.split('+');
        let key = '';
        let needMod = false;
        let needShift = false;

        for (const part of parts) {
          if (part === 'Mod') {
            needMod = true;
          } else if (part === 'Shift') {
            needShift = true;
          } else {
            key = part;
          }
        }

        const modPressed = isMac ? event.metaKey : event.ctrlKey;
        const shiftPressed = event.shiftKey;

        const eventKey = event.key.length === 1 ? event.key.toLowerCase() : event.key;
        const matchKey = key.length === 1 ? key.toLowerCase() : key;

        if (
          eventKey === matchKey &&
          needMod === modPressed &&
          needShift === shiftPressed &&
          event.altKey === false
        ) {
          const handler = this.bindings.get(entry.id);
          if (handler) {
            event.preventDefault();
            event.stopPropagation();
            handler();
          }
          break;
        }
      }
    };

    target.addEventListener('keydown', handleKeyDown as EventListener);

    return () => {
      target.removeEventListener('keydown', handleKeyDown as EventListener);
    };
  }

  setEnabled(v: boolean): void {
    this.enabled = v;
  }
}
