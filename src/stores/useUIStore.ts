import { create } from 'zustand';
import type { ToolType } from '@/types';

interface UIState {
  theme: 'dark';
  sidebarLeftOpen: boolean;
  sidebarRightOpen: boolean;
  activeTool: ToolType;
  showShortcutsModal: boolean;
  showExportModal: boolean;
  setSidebarLeftOpen: (v: boolean) => void;
  setSidebarRightOpen: (v: boolean) => void;
  setActiveTool: (tool: ToolType) => void;
  toggleShortcutsModal: () => void;
  toggleExportModal: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: 'dark',
  sidebarLeftOpen: true,
  sidebarRightOpen: true,
  activeTool: 'select',
  showShortcutsModal: false,
  showExportModal: false,
  setSidebarLeftOpen: (v) => set({ sidebarLeftOpen: v }),
  setSidebarRightOpen: (v) => set({ sidebarRightOpen: v }),
  setActiveTool: (tool) => set({ activeTool: tool }),
  toggleShortcutsModal: () => set((s) => ({ showShortcutsModal: !s.showShortcutsModal })),
  toggleExportModal: () => set((s) => ({ showExportModal: !s.showExportModal })),
}));
