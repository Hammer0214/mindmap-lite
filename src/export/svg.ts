import type { LayoutResult } from '../layout/layout';

const PADDING = 40;
const LINE_HEIGHT = 20;
const FONT_SIZE = 14;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function escapeXml(value: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  };
  return value.replace(/[&<>"']/g, (char) => map[char]);
}

export interface SvgOutput {
  svg: string;
  width: number;
  height: number;
}

/**
 * 把纯布局结果渲染成独立 SVG 字符串。
 * 不依赖当前 viewport：导出完整导图，四周留 40px 白边。
 * 不导出折叠按钮等交互装饰，保证导出图干净。
 */
export function buildSvg(result: LayoutResult): SvgOutput {
  const width = Math.max(1, Math.ceil(result.bounds.width + PADDING * 2));
  const height = Math.max(1, Math.ceil(result.bounds.height + PADDING * 2));

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
  );
  parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);
  parts.push(`<g transform="translate(${PADDING}, ${PADDING})">`);

  parts.push('<g fill="none" stroke="#90a4ae" stroke-width="1.5">');
  for (const edge of result.edges) {
    parts.push(`<path d="${edge.path}"/>`);
  }
  parts.push('</g>');

  for (const node of result.nodes) {
    const textBlock = node.lines.length * LINE_HEIGHT;
    const firstBaseline = node.y + (node.height - textBlock) / 2 + LINE_HEIGHT * 0.8;
    parts.push(
      `<rect x="${round(node.x)}" y="${round(node.y)}" width="${round(node.width)}" height="${round(node.height)}" rx="6" fill="#ffffff" stroke="#b0bec5" stroke-width="1"/>`,
    );
    const tspans = node.lines
      .map((line, index) => {
        const dy = index === 0 ? 0 : LINE_HEIGHT;
        return `<tspan x="${round(node.x + 12)}" dy="${dy}">${escapeXml(line)}</tspan>`;
      })
      .join('');
    parts.push(
      `<text x="${round(node.x + 12)}" y="${round(firstBaseline)}" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="${FONT_SIZE}" fill="#263238">${tspans}</text>`,
    );
  }

  parts.push('</g></svg>');
  return { svg: parts.join(''), width, height };
}
