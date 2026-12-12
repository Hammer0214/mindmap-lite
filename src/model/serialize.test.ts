import { describe, expect, it } from 'vitest';
import { parseDoc, serializeDoc } from './serialize';
import type { MindDoc } from './types';

const sample: MindDoc = {
  version: 1,
  rootId: 'r',
  nodes: {
    r: { id: 'r', parentId: null, children: ['a'], text: '根', collapsed: false },
    a: { id: 'a', parentId: 'r', children: [], text: 'A', collapsed: true },
  },
};

describe('serialize / parseDoc', () => {
  it('往返后文档一致', () => {
    expect(parseDoc(serializeDoc(sample))).toEqual(sample);
  });

  it('丢弃悬空 children 与不可达节点', () => {
    const dirty = JSON.stringify({
      version: 1,
      rootId: 'r',
      nodes: {
        r: { id: 'r', parentId: null, children: ['a', 'ghost'], text: '根', collapsed: false },
        a: { id: 'a', parentId: 'r', children: [], text: 'A', collapsed: false },
        orphan: { id: 'orphan', parentId: 'nobody', children: [], text: '孤儿', collapsed: false },
      },
    });
    const doc = parseDoc(dirty);
    expect(doc.nodes.r.children).toEqual(['a']);
    expect(doc.nodes.orphan).toBeUndefined();
  });

  it('重建 parentId，纠正文件里写错的父子关系', () => {
    const wrong = JSON.stringify({
      version: 1,
      rootId: 'r',
      nodes: {
        r: { id: 'r', parentId: 'a', children: ['a'], text: '根', collapsed: false },
        a: { id: 'a', parentId: 'r', children: [], text: 'A', collapsed: false },
      },
    });
    const doc = parseDoc(wrong);
    expect(doc.nodes.r.parentId).toBeNull();
    expect(doc.nodes.a.parentId).toBe('r');
  });

  it('自引用与环不会导致死循环', () => {
    const loop = JSON.stringify({
      version: 1,
      rootId: 'r',
      nodes: {
        r: { id: 'r', parentId: null, children: ['r', 'a'], text: '根', collapsed: false },
        a: { id: 'a', parentId: 'r', children: ['r', 'a'], text: 'A', collapsed: false },
      },
    });
    const doc = parseDoc(loop);
    expect(doc.nodes.r.children).toEqual(['a']);
    expect(doc.nodes.a.children).toEqual([]);
  });

  it('非法输入抛出可读错误', () => {
    expect(() => parseDoc('not json')).toThrow(/JSON/);
    expect(() => parseDoc('[]')).toThrow(/结构/);
    expect(() => parseDoc(JSON.stringify({ version: 2, rootId: 'r', nodes: {} }))).toThrow(/版本/);
    expect(() => parseDoc(JSON.stringify({ version: 1, rootId: 'nope', nodes: {} }))).toThrow(
      /根节点/,
    );
  });
});
