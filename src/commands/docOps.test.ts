import { describe, expect, it } from 'vitest';
import {
  addChild,
  addSibling,
  collectSubtree,
  removeNode,
  removeSubtree,
  restoreSubtree,
  setCollapsed,
  setText,
} from './docOps';
import type { MindDoc, MindNode } from '../model/types';

function node(
  id: string,
  parentId: string | null,
  text: string,
  children: string[] = [],
  collapsed = false,
): MindNode {
  return { id, parentId, children, text, collapsed };
}

function baseDoc(): MindDoc {
  return {
    version: 1,
    rootId: 'r',
    nodes: {
      r: node('r', null, '根', ['a', 'b']),
      a: node('a', 'r', 'A', ['a1']),
      a1: node('a1', 'a', 'A1'),
      b: node('b', 'r', 'B'),
    },
  };
}

describe('docOps', () => {
  it('addChild 把新节点接到父节点末尾并写进字典', () => {
    const doc = addChild(baseDoc(), 'a', node('a2', 'a', 'A2'));
    expect(doc.nodes.a.children).toEqual(['a1', 'a2']);
    expect(doc.nodes.a2.parentId).toBe('a');
  });

  it('addSibling 支持指定下标，越界时夹紧不抛错', () => {
    const doc = baseDoc();
    expect(addSibling(doc, 'r', 0, node('x', 'r', 'X')).nodes.r.children).toEqual(['x', 'a', 'b']);
    expect(addSibling(doc, 'r', 2, node('y', 'r', 'Y')).nodes.r.children).toEqual(['a', 'b', 'y']);
    expect(addSibling(doc, 'r', 99, node('z', 'r', 'Z')).nodes.r.children).toEqual(['a', 'b', 'z']);
  });

  it('所有操作都不修改传入的文档（不可变更新）', () => {
    const original = baseDoc();
    const snapshot = JSON.stringify(original);
    addChild(original, 'a', node('a2', 'a', 'A2'));
    addSibling(original, 'r', 0, node('x', 'r', 'X'));
    removeNode(original, 'b');
    removeSubtree(original, 'a');
    setText(original, 'r', '改了');
    setCollapsed(original, 'r', true);
    expect(JSON.stringify(original)).toBe(snapshot);
  });

  it('removeNode 只摘掉自己，子节点变成悬空引用（由上层负责）', () => {
    const doc = removeNode(baseDoc(), 'a');
    expect(doc.nodes.a).toBeUndefined();
    expect(doc.nodes.a1).toBeDefined();
    expect(doc.nodes.r.children).toEqual(['b']);
  });

  it('removeSubtree 删掉整棵子树', () => {
    const doc = removeSubtree(baseDoc(), 'a');
    expect(Object.keys(doc.nodes).sort()).toEqual(['b', 'r']);
    expect(doc.nodes.r.children).toEqual(['b']);
  });

  it('根节点受保护：removeSubtree 对 root 无效', () => {
    const doc = baseDoc();
    expect(removeSubtree(doc, 'r')).toBe(doc);
  });

  it('collectSubtree 按前序收集所有后代', () => {
    expect(Object.keys(collectSubtree(baseDoc(), 'a')).sort()).toEqual(['a', 'a1']);
  });

  it('removeSubtree 后 restoreSubtree 能原样还原（含原位置）', () => {
    const doc = baseDoc();
    const index = doc.nodes.r.children.indexOf('a');
    const removed = collectSubtree(doc, 'a');
    const afterRemove = removeSubtree(doc, 'a');
    const restored = restoreSubtree(afterRemove, 'r', 'a', index, removed);
    expect(restored.nodes.r.children).toEqual(['a', 'b']);
    expect(restored.nodes.a1.parentId).toBe('a');
    expect(Object.keys(restored.nodes).sort()).toEqual(['a', 'a1', 'b', 'r']);
  });

  it('setText / setCollapsed 只影响目标节点', () => {
    const t = setText(baseDoc(), 'a', '新文字');
    expect(t.nodes.a.text).toBe('新文字');
    expect(t.nodes.b.text).toBe('B');

    const c = setCollapsed(baseDoc(), 'a', true);
    expect(c.nodes.a.collapsed).toBe(true);
    expect(c.nodes.b.collapsed).toBe(false);
  });
});
