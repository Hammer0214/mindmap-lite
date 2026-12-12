import { uid } from '../model/ids';
import { useMindStore } from '../store/useMindStore';
import {
  createAddChild,
  createAddSibling,
  createDelete,
  createToggleCollapse,
} from './index';

/** 键盘与鼠标共用的节点动作，保证两条入口行为一致且都可撤销。 */

export function addChildAndEdit(parentId: string): void {
  const state = useMindStore.getState();
  if (!state.doc.nodes[parentId]) return;
  const id = uid();
  state.executeCommand(createAddChild(parentId, '子主题', id));
  state.setEditing(id);
}

export function addSiblingAndEdit(siblingId: string, before: boolean): void {
  const state = useMindStore.getState();
  const node = state.doc.nodes[siblingId];
  if (!node?.parentId) return;
  const id = uid();
  state.executeCommand(createAddSibling(siblingId, before, '子主题', id));
  state.setEditing(id);
}

export function deleteNode(id: string): void {
  const state = useMindStore.getState();
  if (!state.doc.nodes[id]?.parentId) return;
  state.executeCommand(createDelete(id));
  state.setEditing(null);
}

export function startEditing(id: string): void {
  const state = useMindStore.getState();
  if (!state.doc.nodes[id]) return;
  state.select(id);
  state.closeContextMenu();
  state.setEditing(id);
}

export function toggleNodeCollapse(id: string): void {
  const state = useMindStore.getState();
  if (!state.doc.nodes[id]) return;
  state.executeCommand(createToggleCollapse(id));
  state.closeContextMenu();
}
