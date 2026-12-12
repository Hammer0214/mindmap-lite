import { ask } from '@tauri-apps/plugin-dialog';
import { useMindStore } from '../store/useMindStore';
import { createEmptyDoc } from '../model/types';
import { openDocFile, saveDocFile } from './tauri';
import { writeDraft } from './draft';

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function openDocument(): Promise<void> {
  const store = useMindStore.getState();
  try {
    const opened = await openDocFile();
    if (!opened) return;
    store.loadDoc(opened.doc, opened.path);
    writeDraft(opened.doc);
    store.setNotice('已打开文件');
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
    store.setDirty(false);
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
    store.setDirty(false);
    writeDraft(store.doc);
    store.setNotice('已另存为文件');
  } catch (error) {
    store.setNotice(`另存为失败：${errorText(error)}`);
  }
}

export async function newDocument(): Promise<void> {
  const store = useMindStore.getState();
  const confirmed = await ask('新建会清空当前画布，未保存的内容将丢失。继续？', {
    title: '新建画布',
    kind: 'warning',
  });
  if (!confirmed) return;
  const doc = createEmptyDoc();
  store.loadDoc(doc, null);
  writeDraft(doc);
  store.setNotice('已新建画布');
}
