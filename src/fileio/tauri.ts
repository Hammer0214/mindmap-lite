import { open, save } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import type { MindDoc } from '../model/types';
import { parseDoc, serializeDoc } from '../model/serialize';

const FILTERS = [{ name: 'MindMap JSON', extensions: ['json'] }];

export interface OpenedDoc {
  doc: MindDoc;
  path: string;
}

/** 打开对话框选中文件；取消返回 null。dialog 选中的路径会被 Tauri 运行时自动授权读写。 */
export async function openDocFile(): Promise<OpenedDoc | null> {
  const selected = await open({ multiple: false, directory: false, filters: FILTERS });
  if (typeof selected !== 'string') return null;
  const text = await readTextFile(selected);
  return { doc: parseDoc(text), path: selected };
}

/** 有路径直接覆写；没有则弹保存对话框。取消返回 null。 */
export async function saveDocFile(doc: MindDoc, path: string | null): Promise<string | null> {
  let target = path;
  if (!target) {
    const selected = await save({ defaultPath: '思维导图.json', filters: FILTERS });
    if (typeof selected !== 'string') return null;
    target = selected.toLowerCase().endsWith('.json') ? selected : `${selected}.json`;
  }
  await writeTextFile(target, serializeDoc(doc));
  return target;
}
