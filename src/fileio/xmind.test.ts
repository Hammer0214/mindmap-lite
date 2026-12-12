import { describe, expect, it } from 'vitest';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { version as packageVersion } from '../../package.json';
import { parseXmind, serializeXmind } from './xmind';
import type { MindDoc } from '../model/types';

const doc: MindDoc = {
  version: 1,
  rootId: 'r',
  nodes: {
    r: { id: 'r', parentId: null, children: ['a', 'b'], text: '中心主题', collapsed: false },
    a: { id: 'a', parentId: 'r', children: ['a1'], text: '分支 A', collapsed: false },
    a1: { id: 'a1', parentId: 'a', children: [], text: 'A1', collapsed: false },
    b: { id: 'b', parentId: 'r', children: ['b1'], text: '分支 B', collapsed: true },
    b1: { id: 'b1', parentId: 'b', children: [], text: 'B1', collapsed: false },
  },
};

/** 打包一个只有 content.json 的最小 .xmind，用于测读取端 */
function pack(content: unknown): Uint8Array {
  return zipSync({ 'content.json': strToU8(JSON.stringify(content)) });
}

function titleTree(d: MindDoc, id: string): unknown {
  const node = d.nodes[id];
  return { text: node.text, collapsed: node.collapsed, children: node.children.map((c) => titleTree(d, c)) };
}

describe('xmind 写入', () => {
  it('往返后文字树与折叠状态保持一致', () => {
    const back = parseXmind(serializeXmind(doc));
    expect(titleTree(back, back.rootId)).toEqual(titleTree(doc, doc.rootId));
  });

  it('包内包含 XMind 认的四个文件', () => {
    const files = Object.keys(unzipSync(serializeXmind(doc))).sort();
    expect(files).toEqual(['content.json', 'content.xml', 'manifest.json', 'metadata.json']);
  });

  it('根主题带 class:"topic"、子主题不带（与真实 XMind 26.x 一致）', () => {
    const files = unzipSync(serializeXmind(doc));
    const sheets = JSON.parse(strFromU8(files['content.json'])) as Array<Record<string, unknown>>;
    const root = sheets[0].rootTopic as Record<string, unknown>;
    expect(root.class).toBe('topic');
    expect(root.structureClass).toBe('org.xmind.ui.logic.right');
    const children = (root.children as { attached: Array<Record<string, unknown>> }).attached;
    expect(children.every((child) => !('class' in child))).toBe(true);
  });

  it('折叠节点写成 branch:"collapsed"', () => {
    const files = unzipSync(serializeXmind(doc));
    const text = strFromU8(files['content.json']);
    expect(text).toContain('"branch":"collapsed"');
  });

  it('metadata 的版本来自 package.json，且结构与真实 XMind 对齐', () => {
    const files = unzipSync(serializeXmind(doc));
    const metadata = JSON.parse(strFromU8(files['metadata.json'])) as Record<string, unknown>;
    const creator = metadata.creator as Record<string, unknown>;
    expect(creator.version).toBe(packageVersion);
    expect(creator.version).not.toBe('0.1.0');
    expect(metadata.dataStructureVersion).toBe('3');
    expect(metadata.layoutEngineVersion).toBe('5');
  });

  it('content.xml 与新格式主题数一致，且转义了尖括号和引号', () => {
    const tricky: MindDoc = {
      version: 1,
      rootId: 'r',
      nodes: { r: { id: 'r', parentId: null, children: [], text: 'a<b>&"q"', collapsed: false } },
    };
    const files = unzipSync(serializeXmind(tricky));
    const xml = strFromU8(files['content.xml']);
    expect(xml).toContain('a&lt;b&gt;&amp;&quot;q&quot;');
    expect(xml.match(/<topic /g)).toHaveLength(1);
  });
});

describe('xmind 读取', () => {
  it('识别 XMind 官方的折叠写法 branch:"folded"', () => {
    const back = parseXmind(
      pack([
        {
          id: 's',
          rootTopic: {
            id: 'r',
            title: 'R',
            children: { attached: [{ id: 'c', title: 'C', branch: 'folded' }] },
          },
        },
      ]),
    );
    expect(back.nodes[back.nodes[back.rootId].children[0]].collapsed).toBe(true);
  });

  it('同时兼容 collapsed:true 与 branch:"collapsed"', () => {
    const back = parseXmind(
      pack([
        {
          id: 's',
          rootTopic: {
            id: 'r',
            title: 'R',
            children: {
              attached: [
                { id: 'c1', title: 'C1', collapsed: true },
                { id: 'c2', title: 'C2', branch: 'collapsed' },
                { id: 'c3', title: 'C3' },
              ],
            },
          },
        },
      ]),
    );
    const collapsedTexts = Object.values(back.nodes)
      .filter((n) => n.collapsed)
      .map((n) => n.text)
      .sort();
    expect(collapsedTexts).toEqual(['C1', 'C2']);
  });

  it('接受 { sheets: [...] } 形式的包装', () => {
    const wrapped = pack({ sheets: [{ id: 's', rootTopic: { id: 'r', title: '包着的' } }] });
    const back = parseXmind(wrapped);
    expect(back.nodes[back.rootId].text).toBe('包着的');
  });

  it('缺 title 的主题退化为空串而不是报错', () => {
    const back = parseXmind(pack([{ id: 's', rootTopic: { id: 'r' } }]));
    expect(back.nodes[back.rootId].text).toBe('');
  });

  it('非 ZIP 与缺少内容文件都抛出可读错误', () => {
    expect(() => parseXmind(strToU8('这不是 zip'))).toThrow(/ZIP/);
    expect(() => parseXmind(zipSync({ 'readme.txt': strToU8('x') }))).toThrow(/content\.(json|xml)/);
  });
});
