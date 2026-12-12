import { useEffect } from 'react';
import { useMindStore } from '../store/useMindStore';
import { createToggleCollapse } from '../commands';
import {
  addChildAndEdit,
  addSiblingAndEdit,
  deleteNode,
  startEditing,
} from '../commands/nodeActions';
import { openDocument, saveAsDocument, saveDocument } from '../fileio/actions';

export function useKeyboard(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const ctrl = event.ctrlKey || event.metaKey;

      // 保存/打开在编辑态也可用，先于输入元素拦截判断
      if (ctrl && event.shiftKey && (event.key === 's' || event.key === 'S')) {
        event.preventDefault();
        void saveAsDocument();
        return;
      }
      if (ctrl && (event.key === 's' || event.key === 'S')) {
        event.preventDefault();
        void saveDocument();
        return;
      }
      if (ctrl && (event.key === 'o' || event.key === 'O')) {
        event.preventDefault();
        void openDocument();
        return;
      }

      const target = event.target as Element | null;
      if (target && target.closest('textarea, input, select, button')) return;
      if (event.defaultPrevented) return;

      const state = useMindStore.getState();
      if (state.contextMenu) {
        state.closeContextMenu();
        if (event.key === 'Escape') {
          event.preventDefault();
          return;
        }
      }
      if (state.editingId) return;

      if (ctrl && (event.key === 'z' || event.key === 'Z')) {
        event.preventDefault();
        if (event.shiftKey) state.redo();
        else state.undo();
        return;
      }
      if (ctrl && (event.key === 'y' || event.key === 'Y')) {
        event.preventDefault();
        state.redo();
        return;
      }
      if (ctrl || event.altKey) return;

      const id = state.selectedId;
      const node = id ? state.doc.nodes[id] : undefined;
      if (!id || !node) return;

      switch (event.key) {
        case 'Tab': {
          event.preventDefault();
          addChildAndEdit(id);
          break;
        }
        case 'Enter': {
          event.preventDefault();
          addSiblingAndEdit(id, event.shiftKey);
          break;
        }
        case 'Delete': {
          event.preventDefault();
          deleteNode(id);
          break;
        }
        case 'F2': {
          event.preventDefault();
          startEditing(id);
          break;
        }
        case 'Escape': {
          event.preventDefault();
          state.setEditing(null);
          break;
        }
        case 'ArrowUp':
        case 'ArrowDown': {
          event.preventDefault();
          if (!node.parentId) break;
          const siblings = state.doc.nodes[node.parentId].children;
          const index = siblings.indexOf(id);
          const next = siblings[index + (event.key === 'ArrowDown' ? 1 : -1)];
          if (next) state.select(next);
          break;
        }
        case 'ArrowLeft': {
          event.preventDefault();
          if (node.parentId) state.select(node.parentId);
          break;
        }
        case 'ArrowRight': {
          event.preventDefault();
          if (node.children.length > 0) {
            if (node.collapsed) state.executeCommand(createToggleCollapse(id));
            state.select(node.children[0]);
          }
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
