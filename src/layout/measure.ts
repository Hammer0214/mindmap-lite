export interface MeasuredText {
  width: number;
  height: number;
  lines: string[];
}

const FONT_SIZE = 14;
const LINE_HEIGHT = 20;
const PAD_X = 12;
const PAD_Y = 8;
const MAX_TEXT_WIDTH = 240 - PAD_X * 2;

function charWidth(ch: string): number {
  const code = ch.codePointAt(0) ?? 0;
  return code <= 0xff ? FONT_SIZE * 0.56 : FONT_SIZE;
}

export function measureText(text: string): MeasuredText {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let current = '';
    let width = 0;
    for (const ch of para) {
      const cw = charWidth(ch);
      if (width + cw > MAX_TEXT_WIDTH && current.length > 0) {
        lines.push(current);
        current = '';
        width = 0;
      }
      current += ch;
      width += cw;
    }
    lines.push(current);
  }

  let textWidth = 0;
  for (const line of lines) {
    let width = 0;
    for (const ch of line) width += charWidth(ch);
    textWidth = Math.max(textWidth, width);
  }

  return {
    lines,
    width: Math.min(240, Math.max(80, textWidth + PAD_X * 2)),
    height: lines.length * LINE_HEIGHT + PAD_Y * 2,
  };
}
