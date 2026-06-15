import React from 'react';
import Modal from '@/components/ui/Modal';
import { DEFAULT_KEYMAP } from '@/services/hotkeys/keymap';
import { useUIStore } from '@/stores/useUIStore';

function formatKeyCombo(combo: string): string {
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  return combo
    .split('+')
    .map((part) => {
      if (part === 'Mod') return isMac ? '⌘' : 'Ctrl';
      if (part === 'Shift') return isMac ? '⇧' : 'Shift';
      if (part === 'ArrowLeft') return '←';
      if (part === 'ArrowRight') return '→';
      if (part === 'ArrowUp') return '↑';
      if (part === 'ArrowDown') return '↓';
      if (part === 'Space') return 'Space';
      if (part === 'Delete') return 'Delete';
      return part.length === 1 ? part.toUpperCase() : part;
    })
    .join(' + ');
}

const ShortcutsModal: React.FC = () => {
  const showShortcutsModal = useUIStore((s) => s.showShortcutsModal);
  const toggleShortcutsModal = useUIStore((s) => s.toggleShortcutsModal);

  const entries = Object.entries(DEFAULT_KEYMAP);
  const mid = Math.ceil(entries.length / 2);
  const leftCol = entries.slice(0, mid);
  const rightCol = entries.slice(mid);

  const renderColumn = (items: [string, { label: string }][]) => (
    <div className="space-y-2">
      {items.map(([combo, entry]) => (
        <div key={combo} className="flex items-center justify-between gap-4 py-1">
          <span className="text-sm text-text-secondary">{entry.label}</span>
          <kbd className="px-2 py-1 text-xs font-mono bg-bg-sub border border-border-default rounded text-text-primary">
            {formatKeyCombo(combo)}
          </kbd>
        </div>
      ))}
    </div>
  );

  return (
    <Modal
      open={showShortcutsModal}
      onClose={toggleShortcutsModal}
      title="快捷键"
    >
      <div className="grid grid-cols-2 gap-x-8">
        {renderColumn(leftCol)}
        {renderColumn(rightCol)}
      </div>
    </Modal>
  );
};

export default ShortcutsModal;
