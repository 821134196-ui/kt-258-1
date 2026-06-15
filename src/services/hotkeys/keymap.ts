export interface KeymapEntry {
  id: string;
  label: string;
}

export const DEFAULT_KEYMAP: Record<string, KeymapEntry> = {
  'Space': { id: 'togglePlay', label: '播放/暂停' },
  'Mod+z': { id: 'undo', label: '撤销' },
  'Mod+Shift+z': { id: 'redo', label: '重做' },
  'ArrowLeft': { id: 'seekBackward', label: '后退 5 秒' },
  'ArrowRight': { id: 'seekForward', label: '前进 5 秒' },
  'a': { id: 'toolSelect', label: '选择工具' },
  'c': { id: 'toolCut', label: '切割工具' },
  'z': { id: 'toolZoom', label: '缩放工具' },
  'i': { id: 'addChapter', label: '在播放头添加章节' },
  'Delete': { id: 'deleteSelection', label: '删除选区' },
  'Mod+s': { id: 'save', label: '保存工程' },
  'Mod+e': { id: 'export', label: '导出' },
  '[': { id: 'setLoopA', label: '设置循环起点 A' },
  ']': { id: 'setLoopB', label: '设置循环终点 B' },
};
