import { open, save } from '@tauri-apps/plugin-dialog';
import { readFile, readTextFile, writeFile, writeTextFile } from '@tauri-apps/plugin-fs';
import type { MindDoc } from '../model/types';
import { parseDoc } from '../model/serialize';
import { parseFreemind, serializeFreemind } from './freemind';
import { parseXmind, serializeXmind } from './xmind';

const OPEN_FILTERS = [
  { name: 'XMind 思维导图', extensions: ['xmind'] },
  { name: 'FreeMind / Freeplane', extensions: ['mm'] },
  { name: 'MindMap Lite JSON（旧版兼容）', extensions: ['json'] },
];

const SAVE_FILTERS = [
  { name: 'XMind 思维导图', extensions: ['xmind'] },
  { name: 'FreeMind / Freeplane', extensions: ['mm'] },
];

type Format = 'xmind' | 'mm' | 'json';

function formatFromPath(path: string): Format | null {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  return ext === 'xmind' || ext === 'mm' || ext === 'json' ? ext : null;
}

export interface OpenedDoc {
  doc: MindDoc;
  path: string;
}

/** 打开对话框选中文件；取消返回 null。dialog 选中的路径会被 Tauri 运行时自动授权读写。 */
export async function openDocFile(): Promise<OpenedDoc | null> {
  const selected = await open({ multiple: false, directory: false, filters: OPEN_FILTERS });
  if (typeof selected !== 'string') return null;

  const format = formatFromPath(selected);
  if (format === 'xmind') {
    return { doc: parseXmind(await readFile(selected)), path: selected };
  }
  const text = await readTextFile(selected);
  const doc = format === 'mm' ? parseFreemind(text) : parseDoc(text);
  return { doc, path: selected };
}

/** 直接覆写已有路径；传 forceDialog 时强制另存为。取消返回 null。 */
export async function saveDocFile(
  doc: MindDoc,
  path: string | null,
  forceDialog = false,
): Promise<string | null> {
  // 旧版 .json 不再作为保存目标，避免静默覆盖历史文件
  const current = path && formatFromPath(path) !== 'json' ? path : null;
  let target = forceDialog ? null : current;
  if (!target) {
    const selected = await save({ defaultPath: '思维导图.xmind', filters: SAVE_FILTERS });
    if (typeof selected !== 'string') return null;
    target = selected;
  }

  let format = formatFromPath(target);
  if (!format) {
    target = `${target}.xmind`;
    format = 'xmind';
  }
  if (format === 'json') {
    target = target.replace(/\.json$/i, '.xmind');
    format = 'xmind';
  }

  if (format === 'xmind') {
    await writeFile(target, serializeXmind(doc));
  } else {
    await writeTextFile(target, serializeFreemind(doc));
  }
  return target;
}
