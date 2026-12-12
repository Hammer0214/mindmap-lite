import { ask } from '@tauri-apps/plugin-dialog';
import { useMindStore } from '../store/useMindStore';
import { createEmptyDoc } from '../model/types';
import { docFromStartupFile, openDocFile, saveDocFile, takeStartupFile } from './tauri';
import { writeDraft } from './draft';

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 会清空画布的操作前的统一拦截：有未保存修改时先问一次。 */
async function confirmDiscard(action: string): Promise<boolean> {
  const store = useMindStore.getState();
  if (!store.dirty) return true;
  return ask(`当前修改尚未保存，${action}会丢弃这些修改。继续？`, {
    title: '有未保存的修改',
    kind: 'warning',
  });
}

export async function openDocument(): Promise<void> {
  const store = useMindStore.getState();
  try {
    if (!(await confirmDiscard('打开其他文件'))) return;
    const opened = await openDocFile();
    if (!opened) return;
    store.loadDoc(opened.doc, opened.path);
    writeDraft(opened.doc);
    store.setNotice('已打开文件');
  } catch (error) {
    store.setNotice(`打开失败：${errorText(error)}`);
  }
}

/** 由 Windows“打开方式”传入的文件；Rust 侧只提供一次，StrictMode 下重复调用不会重复打开。 */
export async function openStartupDocument(): Promise<void> {
  const store = useMindStore.getState();
  try {
    const startupFile = await takeStartupFile();
    if (!startupFile) return;
    const doc = docFromStartupFile(startupFile);
    store.loadDoc(doc, startupFile.path);
    writeDraft(doc);
    store.setNotice('已打开关联文件');
  } catch (error) {
    store.setNotice(`打开失败：${errorText(error)}`);
  }
}

export async function saveDocument(): Promise<void> {
  const store = useMindStore.getState();
  try {
    const savedPath = await saveDocFile(store.doc, store.filePath);
    if (!savedPath) return;
    store.setFilePath(savedPath);
    store.markSaved();
    writeDraft(store.doc);
    store.setNotice('已保存到文件');
  } catch (error) {
    store.setNotice(`保存失败：${errorText(error)}`);
  }
}

export async function saveAsDocument(): Promise<void> {
  const store = useMindStore.getState();
  try {
    const savedPath = await saveDocFile(store.doc, store.filePath, true);
    if (!savedPath) return;
    store.setFilePath(savedPath);
    store.markSaved();
    writeDraft(store.doc);
    store.setNotice('已另存为文件');
  } catch (error) {
    store.setNotice(`另存为失败：${errorText(error)}`);
  }
}

export async function newDocument(): Promise<void> {
  const store = useMindStore.getState();
  if (!(await confirmDiscard('新建画布'))) return;
  const doc = createEmptyDoc();
  store.loadDoc(doc, null);
  writeDraft(doc);
  store.setNotice('已新建画布');
}
