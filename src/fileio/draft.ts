import type { MindDoc } from '../model/types';
import { parseDoc, serializeDoc } from '../model/serialize';

export const DRAFT_KEY = 'mindmap-lite:draft:v1';

export function readDraft(): MindDoc | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return parseDoc(raw);
  } catch {
    return null;
  }
}

export function writeDraft(doc: MindDoc): void {
  try {
    localStorage.setItem(DRAFT_KEY, serializeDoc(doc));
  } catch {
    // 存储不可用或超配额时静默失败，不影响编辑
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}
