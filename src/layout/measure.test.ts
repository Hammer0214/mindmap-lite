import { describe, expect, it } from 'vitest';
import { measureText } from './measure';

/**
 * 这些断言同时是"编辑框尺寸"修复的保护网：
 * measure 给出的 width 是"文本区 + 左右各 12px 内边距"，
 * EditorOverlay 必须让 textarea 的内容区等于 width - 24，否则长行会多折一行并被裁掉。
 */
const PAD_X = 12;
const LINE_HEIGHT = 20;
const PAD_Y = 8;

describe('measureText', () => {
  it('中文按 1em 计宽，短标题落在最小宽度 80', () => {
    const m = measureText('子主题');
    expect(m.lines).toEqual(['子主题']);
    expect(m.width).toBe(80); // 3 * 14 + 24 = 66 -> clamp 到 80
    expect(m.height).toBe(LINE_HEIGHT + PAD_Y * 2);
  });

  it('单行标题的宽度 = 文本宽 + 左右内边距', () => {
    const text = '一二三四五六七'; // 7 * 14 = 98
    const m = measureText(text);
    expect(m.lines).toHaveLength(1);
    expect(m.width).toBe(98 + PAD_X * 2);
  });

  it('超长中文折行后宽度取最长行，不超过 240 上限', () => {
    const text = '一个比较长的中文分支标题用来测试换行行为'; // 20 字 = 280px > 216，必折行
    const m = measureText(text);
    expect(m.lines.length).toBeGreaterThan(1);
    expect(m.lines.join('')).toBe(text);
    expect(m.width).toBeLessThanOrEqual(240);
    expect(m.width).toBeGreaterThanOrEqual(80);
    // 宽度由折行后最长的那一行决定：15 字 = 210 + 24 = 234
    const widest = Math.max(...m.lines.map((line) => [...line].length * 14));
    expect(m.width).toBe(Math.min(240, widest + PAD_X * 2));
    expect(m.height).toBe(m.lines.length * LINE_HEIGHT + PAD_Y * 2);
  });

  it('显式换行保留为独立行，空行也占一行', () => {
    const m = measureText('第一行\n\n第三行');
    expect(m.lines).toEqual(['第一行', '', '第三行']);
    expect(m.height).toBe(3 * LINE_HEIGHT + PAD_Y * 2);
  });

  it('西文比中文窄（估算 0.56em），因此不会把西文撑到中文宽度', () => {
    const cjk = measureText('中文中文中文中文中文').width;
    const latin = measureText('abcdefghij').width;
    expect(latin).toBeLessThan(cjk);
  });

  it('空字符串仍然返回一行高度，避免节点塌成 0', () => {
    const m = measureText('');
    expect(m.lines).toEqual(['']);
    expect(m.height).toBeGreaterThan(0);
    expect(m.width).toBe(80);
  });
});
