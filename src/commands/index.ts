import type { MindNode } from '../model/types';
import { uid } from '../model/ids';
import { useMindStore } from '../store/useMindStore';
import type { Command } from './types';
import * as ops from './docOps';

const NOOP: Command = {
  do() {},
  undo() {},
};

export function createAddChild(
  parentId: string,
  text = '子主题',
  id: string = uid(),
): Command {
  const parent = useMindStore.getState().doc.nodes[parentId];
  if (!parent) return NOOP;
  const wasCollapsed = parent.collapsed;
  const previousSelected = useMindStore.getState().selectedId;
  const node: MindNode = { id, parentId, children: [], text, collapsed: false };

  return {
    do() {
      const state = useMindStore.getState();
      let doc = state.doc;
      if (wasCollapsed) doc = ops.setCollapsed(doc, parentId, false);
      doc = ops.addChild(doc, parentId, node);
      state.setDoc(doc);
      state.select(id);
    },
    undo() {
      const state = useMindStore.getState();
      let doc = ops.removeNode(state.doc, id);
      if (wasCollapsed) doc = ops.setCollapsed(doc, parentId, true);
      state.setDoc(doc);
      state.select(previousSelected);
    },
  };
}

export function createAddSibling(
  siblingId: string,
  before: boolean,
  text = '子主题',
  id: string = uid(),
): Command {
  const state0 = useMindStore.getState();
  const ref = state0.doc.nodes[siblingId];
  if (!ref || !ref.parentId) return NOOP;
  const parentId = ref.parentId;
  const previousSelected = state0.selectedId;
  const node: MindNode = { id, parentId, children: [], text, collapsed: false };

  return {
    do() {
      const state = useMindStore.getState();
      const parent = state.doc.nodes[parentId];
      if (!parent) return;
      const index = parent.children.indexOf(siblingId);
      const at = before ? index : index + 1;
      state.setDoc(ops.addSibling(state.doc, parentId, at, node));
      state.select(id);
    },
    undo() {
      const state = useMindStore.getState();
      state.setDoc(ops.removeNode(state.doc, id));
      state.select(previousSelected);
    },
  };
}

export function createDelete(id: string): Command {
  const state0 = useMindStore.getState();
  const doc0 = state0.doc;
  const node = doc0.nodes[id];
  if (!node || !node.parentId) return NOOP;
  const parentId = node.parentId;
  const index = doc0.nodes[parentId].children.indexOf(id);
  const removed = ops.collectSubtree(doc0, id);
  const previousSelected = state0.selectedId;

  return {
    do() {
      const state = useMindStore.getState();
      state.setDoc(ops.removeSubtree(state.doc, id));
      state.select(parentId);
    },
    undo() {
      const state = useMindStore.getState();
      state.setDoc(ops.restoreSubtree(state.doc, parentId, id, index, removed));
      state.select(previousSelected);
    },
  };
}

export function createEditText(id: string, before: string, after: string): Command {
  if (before === after) return NOOP;
  return {
    do() {
      const state = useMindStore.getState();
      state.setDoc(ops.setText(state.doc, id, after));
    },
    undo() {
      const state = useMindStore.getState();
      state.setDoc(ops.setText(state.doc, id, before));
    },
  };
}

export function createToggleCollapse(id: string): Command {
  const node = useMindStore.getState().doc.nodes[id];
  if (!node) return NOOP;
  const was = node.collapsed;
  return {
    do() {
      const state = useMindStore.getState();
      state.setDoc(ops.setCollapsed(state.doc, id, !was));
    },
    undo() {
      const state = useMindStore.getState();
      state.setDoc(ops.setCollapsed(state.doc, id, was));
    },
  };
}
