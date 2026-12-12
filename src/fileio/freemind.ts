import { uid } from '../model/ids';
import type { MindDoc, MindNode } from '../model/types';

/** FreeMind / Freeplane .mm：单文件 XML，node 的 TEXT 属性即节点文字。 */

interface RawNode {
  text: string;
  folded: boolean;
  children: RawNode[];
}

function localName(element: Element): string {
  return element.localName || element.tagName.toLowerCase();
}

function nodeText(element: Element): string {
  const rich = Array.from(element.children).find(
    (child) => localName(child) === 'richcontent' && child.getAttribute('TYPE') === 'NODE',
  );
  let text = rich ? rich.textContent ?? '' : element.getAttribute('TEXT') ?? '';
  if (/<html[\s>]/i.test(text)) {
    text = new DOMParser().parseFromString(text, 'text/html').body.textContent ?? '';
  }
  return text.replace(/\r\n?/g, '\n');
}

function parseRaw(element: Element): RawNode {
  return {
    text: nodeText(element),
    folded: element.getAttribute('FOLDED') === 'true',
    children: Array.from(element.children)
      .filter((child) => localName(child) === 'node')
      .map(parseRaw),
  };
}

export function parseFreemind(text: string): MindDoc {
  const xml = new DOMParser().parseFromString(text, 'application/xml');
  if (xml.getElementsByTagName('parsererror').length > 0) throw new Error('.mm 文件不是合法的 XML');
  const root = Array.from(xml.documentElement.children).find(
    (child) => localName(child) === 'node',
  );
  if (!root) throw new Error('.mm 文件缺少根节点');

  const raw = parseRaw(root);
  const rootId = uid();
  const nodes: Record<string, MindNode> = {};

  const build = (item: RawNode, id: string, parentId: string | null): void => {
    nodes[id] = {
      id,
      parentId,
      children: [],
      text: item.text,
      collapsed: item.folded,
    };
    for (const child of item.children) {
      const childId = uid();
      nodes[id].children.push(childId);
      build(child, childId, id);
    }
  };
  build(raw, rootId, null);
  return { version: 1, rootId, nodes };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\r\n?/g, '\n')
    .replace(/\n/g, '&#10;');
}

function emitNode(node: MindNode, doc: MindDoc, indent: string): string {
  const attrs = [`TEXT="${escapeXml(node.text)}"`];
  if (node.collapsed && node.children.length > 0) attrs.push('FOLDED="true"');
  const open = `${indent}<node ${attrs.join(' ')}`;
  if (node.children.length === 0) return `${open}/>`;
  const children = node.children
    .map((id) => doc.nodes[id])
    .filter((child): child is MindNode => Boolean(child))
    .map((child) => emitNode(child, doc, `${indent}  `))
    .join('\n');
  return `${open}>\n${children}\n${indent}</node>`;
}

export function serializeFreemind(doc: MindDoc): string {
  const root = doc.nodes[doc.rootId];
  if (!root) throw new Error('文档缺少根节点');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<map version="1.0.1">',
    emitNode(root, doc, '  '),
    '</map>',
    '',
  ].join('\n');
}
