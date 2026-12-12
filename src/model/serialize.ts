import type { MindDoc, MindNode } from './types';

export function serializeDoc(doc: MindDoc): string {
  return JSON.stringify(doc, null, 2);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 解析并修复 .json：丢弃悬空 children / 不可达节点，重建 parentId。
 * 结构性问题直接抛错，由调用方提示用户。
 */
export function parseDoc(text: string): MindDoc {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('文件内容不是合法的 JSON');
  }
  if (!isRecord(data)) throw new Error('文件结构不正确');
  if (data.version !== 1) throw new Error('不支持的文件版本（仅支持 version 1）');
  if (typeof data.rootId !== 'string' || !isRecord(data.nodes)) {
    throw new Error('文件缺少 rootId 或 nodes');
  }

  const parsed: Record<string, MindNode> = {};
  for (const [key, value] of Object.entries(data.nodes)) {
    if (!isRecord(value) || typeof value.text !== 'string') continue;
    if (typeof value.id !== 'string' || value.id !== key) continue;
    if (!Array.isArray(value.children)) continue;
    parsed[key] = {
      id: key,
      parentId: typeof value.parentId === 'string' ? value.parentId : null,
      children: value.children.filter((child): child is string => typeof child === 'string'),
      text: value.text,
      collapsed: value.collapsed === true,
    };
  }

  const rootId = data.rootId;
  const root = parsed[rootId];
  if (!root) throw new Error('找不到根节点');

  const reachable = new Set<string>();
  const walk = (id: string, parentId: string | null): void => {
    const node = parsed[id];
    if (!node || reachable.has(id)) return;
    reachable.add(id);
    node.parentId = parentId;
    const kept: string[] = [];
    for (const childId of node.children) {
      if (childId === id || reachable.has(childId) || !parsed[childId]) continue;
      kept.push(childId);
      walk(childId, id);
    }
    node.children = kept;
  };
  walk(rootId, null);

  const nodes: Record<string, MindNode> = {};
  for (const id of reachable) nodes[id] = parsed[id];
  return { version: 1, rootId, nodes };
}
