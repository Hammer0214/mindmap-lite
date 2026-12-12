import { describe, expect, it } from 'vitest';
import { SIBLING_GAP, layout } from './layout';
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

const doc: MindDoc = {
  version: 1,
  rootId: 'r',
  nodes: {
    r: node('r', null, '中心主题', ['a', 'b']),
    a: node('a', 'r', '短', ['a1', 'a2']),
    a1: node('a1', 'a', '一个比较长的中文分支标题用来测试换行行为'),
    a2: node('a2', 'a', 'A2'),
    b: node('b', 'r', 'B 分支', ['b1']),
    b1: node('b1', 'b', 'B1'),
  },
};

const byId = (d: MindDoc) => new Map(layout(d).nodes.map((n) => [n.id, n]));

/** 子树在垂直方向占用的区间（节点自身或它的后代撑出来的高度） */
function span(d: MindDoc, id: string): [number, number] {
  const map = byId(d);
  const self = map.get(id)!;
  const kids = d.nodes[id].children;
  if (d.nodes[id].collapsed || kids.length === 0) return [self.y, self.y + self.height];
  const childSpans = kids.map((kid) => span(d, kid));
  return [
    Math.min(self.y, childSpans[0][0]),
    Math.max(self.y + self.height, childSpans[childSpans.length - 1][1]),
  ];
}

describe('layout', () => {
  it('同列子节点按 SIBLING_GAP 分隔且不重叠', () => {
    for (const parentId of ['r', 'a']) {
      const kids = doc.nodes[parentId].children;
      for (let i = 0; i < kids.length - 1; i++) {
        const [, bottom] = span(doc, kids[i]);
        const [top] = span(doc, kids[i + 1]);
        expect(top - bottom).toBeCloseTo(SIBLING_GAP, 5);
      }
    }
  });

  it('父节点在自己的子块中垂直居中', () => {
    const map = byId(doc);
    for (const parentId of ['r', 'a']) {
      const kids = doc.nodes[parentId].children;
      const [blockTop] = span(doc, kids[0]);
      const [, blockBottom] = span(doc, kids[kids.length - 1]);
      const parent = map.get(parentId)!;
      const parentCenter = parent.y + parent.height / 2;
      expect(parentCenter).toBeCloseTo((blockTop + blockBottom) / 2, 5);
    }
  });

  it('子节点按列等距右移，根节点在 x=0', () => {
    const map = byId(doc);
    expect(map.get('r')!.x).toBe(0);
    expect(map.get('a')!.x).toBe(300);
    expect(map.get('a1')!.x).toBe(600);
  });

  it('折叠节点不产生子节点，也不产生它的连线', () => {
    const collapsed: MindDoc = {
      ...doc,
      nodes: { ...doc.nodes, a: { ...doc.nodes.a, collapsed: true } },
    };
    const result = layout(collapsed);
    const ids = result.nodes.map((n) => n.id);
    expect(ids).not.toContain('a1');
    expect(ids).not.toContain('a2');
    // 剩下的边：r->a、r->b、b->b1
    expect(result.edges.map((e) => `${e.fromId}->${e.toId}`).sort()).toEqual([
      'b->b1',
      'r->a',
      'r->b',
    ]);
  });

  it('连线起点是父节点右边缘中点，终点是子节点左边缘中点', () => {
    const result = layout(doc);
    const map = new Map(result.nodes.map((n) => [n.id, n]));
    const parent = map.get('r')!;
    const child = map.get('a')!;
    const edge = result.edges.find((e) => e.fromId === 'r' && e.toId === 'a')!;
    expect(edge.path).toContain(`M ${parent.x + parent.width} ${parent.y + parent.height / 2}`);
    expect(edge.path.endsWith(`${child.x} ${child.y + child.height / 2}`)).toBe(true);
  });

  it('bounds 覆盖最右列与最下节点', () => {
    const result = layout(doc);
    const maxRight = Math.max(...result.nodes.map((n) => n.x + n.width));
    const maxBottom = Math.max(...result.nodes.map((n) => n.y + n.height));
    expect(result.bounds.width).toBeCloseTo(maxRight, 5);
    expect(result.bounds.height).toBeCloseTo(maxBottom, 5);
  });

  it('大图不因重复求子树高度而退化成平方级耗时（记忆化回归）', () => {
    const nodes: Record<string, MindNode> = {};
    const width = 6;
    const depth = 5;
    const build = (id: string, level: number, parentId: string | null): void => {
      const children: string[] = [];
      if (level < depth) {
        for (let i = 0; i < width; i++) {
          const childId = `${id}-${i}`;
          children.push(childId);
          build(childId, level + 1, id);
        }
      }
      nodes[id] = node(id, parentId, `节点 ${id}`, children);
    };
    build('r', 0, null);
    const big: MindDoc = { version: 1, rootId: 'r', nodes };

    const started = performance.now();
    const result = layout(big);
    const elapsed = performance.now() - started;

    expect(result.nodes).toHaveLength(Object.keys(nodes).length);
    expect(elapsed).toBeLessThan(1000);
  });
});
