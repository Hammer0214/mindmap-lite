import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { uid } from '../model/ids';
import type { MindDoc, MindNode } from '../model/types';
import { APP_VERSION } from '../model/version';

/** 新版 XMind（Zen / 2020+）以 ZIP 内的 content.json 为准；旧版只有 content.xml。 */

interface XTopic {
  title?: string;
  collapsed?: boolean;
  branch?: string;
  children?: { attached?: XTopic[] };
}

interface RawTopic {
  text: string;
  collapsed: boolean;
  children: RawTopic[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asTopic(value: unknown): XTopic | null {
  if (!isRecord(value)) return null;
  const children = isRecord(value.children) && Array.isArray(value.children.attached)
    ? { attached: value.children.attached.map((item) => asTopic(item)).filter((t): t is XTopic => t !== null) }
    : undefined;
  return {
    title: typeof value.title === 'string' ? value.title : '',
    // 折叠的三种历史写法：collapsed:true / branch:"collapsed" / branch:"folded"（XMind 官方写 folded）
    collapsed:
      value.collapsed === true ||
      value.branch === 'collapsed' ||
      value.branch === 'folded' ||
      value.folded === true,
    children,
  };
}

function parseJsonTopic(value: unknown): RawTopic {
  const topic = asTopic(value);
  if (!topic) return { text: '', collapsed: false, children: [] };
  return {
    text: topic.title ?? '',
    collapsed: topic.collapsed === true,
    children: (topic.children?.attached ?? []).map(parseJsonTopic),
  };
}

function localName(element: Element): string {
  return element.localName || element.tagName.toLowerCase();
}

function parseXmlTopic(element: Element): RawTopic {
  const title = Array.from(element.children).find((child) => localName(child) === 'title');
  const topicsGroup = Array.from(element.children)
    .filter((child) => localName(child) === 'children')
    .flatMap((children) => Array.from(children.children))
    .filter((group) => localName(group) === 'topics' && group.getAttribute('type') === 'attached')
    .flatMap((group) => Array.from(group.children))
    .filter((child) => localName(child) === 'topic');
  return {
    text: title?.textContent ?? '',
    // 旧版 content.xml 用 branch="folded" 表达折叠（XMind 8 的写法）
    collapsed: element.getAttribute('branch') === 'folded',
    children: topicsGroup.map(parseXmlTopic),
  };
}

function findRawTopic(files: Record<string, Uint8Array>): RawTopic {
  const jsonFile = files['content.json'];
  if (jsonFile) {
    let data: unknown;
    try {
      data = JSON.parse(strFromU8(jsonFile));
    } catch {
      throw new Error('.xmind 的 content.json 不是合法 JSON');
    }
    const sheets = Array.isArray(data)
      ? data
      : isRecord(data) && Array.isArray(data.sheets) ? data.sheets : [];
    const sheet = sheets.find((item) => isRecord(item) && isRecord(item.rootTopic));
    if (!sheet || !isRecord(sheet)) throw new Error('.xmind 缺少可识别的工作表');
    return parseJsonTopic(sheet.rootTopic);
  }

  const xmlFile = files['content.xml'];
  if (xmlFile) {
    const xml = new DOMParser().parseFromString(strFromU8(xmlFile), 'application/xml');
    const topic = Array.from(xml.getElementsByTagName('sheet')).flatMap((sheet) =>
      Array.from(sheet.children).filter((child) => localName(child) === 'topic'),
    )[0];
    if (!topic) throw new Error('.xmind 的 content.xml 中缺少根节点');
    return parseXmlTopic(topic);
  }

  throw new Error('.xmind 中找不到 content.json 或 content.xml');
}

function buildDoc(raw: RawTopic): MindDoc {
  const rootId = uid();
  const nodes: Record<string, MindNode> = {};
  const build = (item: RawTopic, id: string, parentId: string | null): void => {
    nodes[id] = {
      id,
      parentId,
      children: [],
      text: item.text,
      collapsed: item.collapsed,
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

export function parseXmind(data: Uint8Array): MindDoc {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(data);
  } catch {
    throw new Error('文件不是有效的 .xmind（ZIP）包');
  }
  return buildDoc(findRawTopic(files));
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function jsonTopic(doc: MindDoc, id: string): Record<string, unknown> {
  const node = doc.nodes[id];
  if (!node) return {};
  const topic: Record<string, unknown> = { id: node.id, title: node.text };
  if (node.collapsed && node.children.length > 0) topic.branch = 'collapsed';
  if (node.children.length > 0) {
    topic.children = { attached: node.children.map((childId) => jsonTopic(doc, childId)) };
  }
  return topic;
}

function xmlTopic(doc: MindDoc, id: string): string {
  const node = doc.nodes[id];
  if (!node) return '';
  const head = `<topic id="${escapeXml(node.id)}"><title>${escapeXml(node.text)}</title>`;
  if (node.children.length === 0) return `${head}</topic>`;
  const children = node.children
    .map((childId) => xmlTopic(doc, childId))
    .join('');
  return `${head}<children><topics type="attached">${children}</topics></children></topic>`;
}

export function serializeXmind(doc: MindDoc): Uint8Array {
  const root = doc.nodes[doc.rootId];
  if (!root) throw new Error('文档缺少根节点');
  const sheetId = uid();
  const content = [
    {
      id: sheetId,
      class: 'sheet',
      title: '思维导图',
      rootTopic: {
        ...jsonTopic(doc, doc.rootId),
        // 真实 XMind 26.x 写出的根主题带 class:"topic"（子主题不带），这里对齐
        class: 'topic',
        structureClass: 'org.xmind.ui.logic.right',
      },
    },
  ];
  // dataStructureVersion / layoutEngineVersion 与真实 XMind 26.04 文件保持一致，
  // 避免 XMind 按旧版本语义做迁移判断。
  const metadata = {
    creator: { name: 'MindMap Lite', version: APP_VERSION },
    dataStructureVersion: '3',
    layoutEngineVersion: '5',
  };
  const manifest = {
    'file-entries': {
      'content.json': {},
      'content.xml': {},
      'metadata.json': {},
    },
  };
  const contentXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="no"?>',
    `<xmap-content xmlns="urn:xmind:xmap:xmlns:content:2.0" version="2.0">`,
    `<sheet id="${escapeXml(sheetId)}">${xmlTopic(doc, doc.rootId)}</sheet>`,
    '</xmap-content>',
  ].join('\n');

  return zipSync(
    {
      'content.json': strToU8(JSON.stringify(content)),
      'content.xml': strToU8(contentXml),
      'metadata.json': strToU8(JSON.stringify(metadata)),
      'manifest.json': strToU8(JSON.stringify(manifest)),
    },
    { level: 6 },
  );
}
