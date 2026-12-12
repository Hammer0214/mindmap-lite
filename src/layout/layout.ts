import type { MindDoc, MindNode } from '../model/types';
import { measureText } from './measure';

export const COLUMN_WIDTH = 300;
export const SIBLING_GAP = 16;

export interface LayoutNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  lines: string[];
  hasChildren: boolean;
  collapsed: boolean;
}

export interface LayoutEdge {
  fromId: string;
  toId: string;
  path: string;
}

export interface LayoutResult {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  bounds: { width: number; height: number };
}

interface Measured {
  width: number;
  height: number;
  lines: string[];
}

function bezier(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(30, (x2 - x1) / 2);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

export function layout(doc: MindDoc): LayoutResult {
  const measured = new Map<string, Measured>();
  for (const node of Object.values(doc.nodes)) {
    const m = measureText(node.text);
    measured.set(node.id, { width: m.width, height: m.height, lines: m.lines });
  }

  // 子树高度会被父级多次重复求值（立体块累加 + 逐个放置），
  // 记忆化后整体从 O(n²) 降到 O(n)，语义完全不变。
  const heightCache = new Map<string, number>();

  const subtreeHeight = (id: string): number => {
    const cached = heightCache.get(id);
    if (cached !== undefined) return cached;
    const node: MindNode = doc.nodes[id];
    const m = measured.get(id)!;
    let height: number;
    if (node.collapsed || node.children.length === 0) {
      height = m.height;
    } else {
      let sum = 0;
      node.children.forEach((childId, i) => {
        sum += subtreeHeight(childId);
        if (i < node.children.length - 1) sum += SIBLING_GAP;
      });
      height = Math.max(m.height, sum);
    }
    heightCache.set(id, height);
    return height;
  };

  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];

  const place = (id: string, left: number, top: number): LayoutNode => {
    const node = doc.nodes[id];
    const m = measured.get(id)!;
    const total = subtreeHeight(id);
    const y = top + (total - m.height) / 2;
    const placed: LayoutNode = {
      id,
      x: left,
      y,
      width: m.width,
      height: m.height,
      text: node.text,
      lines: m.lines,
      hasChildren: node.children.length > 0,
      collapsed: node.collapsed,
    };
    nodes.push(placed);

    if (!node.collapsed && node.children.length > 0) {
      const childX = left + COLUMN_WIDTH;
      let blockHeight = 0;
      node.children.forEach((childId, index) => {
        blockHeight += subtreeHeight(childId);
        if (index < node.children.length - 1) blockHeight += SIBLING_GAP;
      });
      // total 可能等于父节点高（父比整块子节点还高），此时把子块居中放
      let childTop = top + (total - blockHeight) / 2;
      for (const childId of node.children) {
        const child = place(childId, childX, childTop);
        edges.push({
          fromId: id,
          toId: childId,
          path: bezier(left + m.width, y + m.height / 2, childX, child.y + child.height / 2),
        });
        childTop += subtreeHeight(childId) + SIBLING_GAP;
      }
    }
    return placed;
  };

  place(doc.rootId, 0, 0);

  let maxRight = 0;
  let maxBottom = 0;
  for (const n of nodes) {
    maxRight = Math.max(maxRight, n.x + n.width);
    maxBottom = Math.max(maxBottom, n.y + n.height);
  }
  return { nodes, edges, bounds: { width: maxRight, height: maxBottom } };
}
