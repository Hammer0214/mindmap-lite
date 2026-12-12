import { save } from '@tauri-apps/plugin-dialog';
import { writeFile, writeTextFile } from '@tauri-apps/plugin-fs';
import { layout } from '../layout/layout';
import { useMindStore } from '../store/useMindStore';
import { buildSvg } from './svg';
import { svgToPngBlob } from './raster';

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function choosePath(fileName: string, extension: 'svg' | 'png'): Promise<string | null> {
  const selected = await save({
    defaultPath: fileName,
    filters: [{ name: extension.toUpperCase(), extensions: [extension] }],
  });
  if (typeof selected !== 'string') return null;
  return selected.toLowerCase().endsWith(`.${extension}`) ? selected : `${selected}.${extension}`;
}

export async function exportSvg(): Promise<void> {
  const store = useMindStore.getState();
  try {
    const path = await choosePath('思维导图.svg', 'svg');
    if (!path) return;
    const { svg } = buildSvg(layout(store.doc));
    await writeTextFile(path, svg);
    store.setNotice('已导出 SVG');
  } catch (error) {
    store.setNotice(`导出 SVG 失败：${errorText(error)}`);
  }
}

export async function exportPng(): Promise<void> {
  const store = useMindStore.getState();
  try {
    const path = await choosePath('思维导图.png', 'png');
    if (!path) return;
    const { svg, width, height } = buildSvg(layout(store.doc));
    const blob = await svgToPngBlob(svg, width, height, 2);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    await writeFile(path, bytes);
    store.setNotice(`已导出 PNG（${width * 2} × ${height * 2}）`);
  } catch (error) {
    store.setNotice(`导出 PNG 失败：${errorText(error)}`);
  }
}
