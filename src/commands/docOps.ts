import type { MindDoc, MindNode } from '../model/types';

export function addChild(doc: MindDoc, parentId: string, node: MindNode): MindDoc {
  const parent = doc.nodes[parentId];
  if (!parent) return doc;
  return {
    ...doc,
    nodes: {
      ...doc.nodes,
      [parentId]: { ...parent, children: [...parent.children, node.id] },
      [node.id]: node,
    },
  };
}

export function addSibling(
  doc: MindDoc,
  parentId: string,
  index: number,
  node: MindNode,
): MindDoc {
  const parent = doc.nodes[parentId];
  if (!parent) return doc;
  const children = [...parent.children];
  children.splice(Math.max(0, Math.min(index, children.length)), 0, node.id);
  return {
    ...doc,
    nodes: {
      ...doc.nodes,
      [parentId]: { ...parent, children },
      [node.id]: node,
    },
  };
}

export function removeNode(doc: MindDoc, id: string): MindDoc {
  const node = doc.nodes[id];
  if (!node) return doc;
  const nodes = { ...doc.nodes };
  delete nodes[id];
  if (node.parentId) {
    const parent = nodes[node.parentId];
    if (parent) {
      nodes[node.parentId] = {
        ...parent,
        children: parent.children.filter((c) => c !== id),
      };
    }
  }
  return { ...doc, nodes };
}

export function collectSubtree(doc: MindDoc, id: string): Record<string, MindNode> {
  const out: Record<string, MindNode> = {};
  const walk = (nodeId: string): void => {
    const node = doc.nodes[nodeId];
    if (!node) return;
    out[nodeId] = node;
    node.children.forEach(walk);
  };
  walk(id);
  return out;
}

export function removeSubtree(doc: MindDoc, id: string): MindDoc {
  const node = doc.nodes[id];
  if (!node || !node.parentId) return doc;
  const removed = collectSubtree(doc, id);
  const nodes = { ...doc.nodes };
  for (const key of Object.keys(removed)) delete nodes[key];
  const parent = nodes[node.parentId];
  if (parent) {
    nodes[node.parentId] = {
      ...parent,
      children: parent.children.filter((c) => c !== id),
    };
  }
  return { ...doc, nodes };
}

export function restoreSubtree(
  doc: MindDoc,
  parentId: string,
  id: string,
  index: number,
  removed: Record<string, MindNode>,
): MindDoc {
  const parent = doc.nodes[parentId];
  if (!parent) return doc;
  const children = [...parent.children];
  children.splice(Math.max(0, Math.min(index, children.length)), 0, id);
  return {
    ...doc,
    nodes: { ...doc.nodes, ...removed, [parentId]: { ...parent, children } },
  };
}

export function setText(doc: MindDoc, id: string, text: string): MindDoc {
  const node = doc.nodes[id];
  if (!node) return doc;
  return { ...doc, nodes: { ...doc.nodes, [id]: { ...node, text } } };
}

export function setCollapsed(doc: MindDoc, id: string, collapsed: boolean): MindDoc {
  const node = doc.nodes[id];
  if (!node) return doc;
  return { ...doc, nodes: { ...doc.nodes, [id]: { ...node, collapsed } } };
}
