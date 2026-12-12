import { useEffect, useRef, useState } from 'react';
import type { LayoutResult } from '../layout/layout';
import type { ViewTransform } from '../layout/view';
import { useMindStore } from '../store/useMindStore';
import { createEditText } from '../commands';

interface Props {
  result: LayoutResult;
  transform: ViewTransform;
}

export function EditorOverlay({ result, transform }: Props) {
  const editingId = useMindStore((s) => s.editingId);
  const doc = useMindStore((s) => s.doc);
  const setEditing = useMindStore((s) => s.setEditing);
  const executeCommand = useMindStore((s) => s.executeCommand);

  const node = editingId ? doc.nodes[editingId] : undefined;
  const geo = editingId ? result.nodes.find((n) => n.id === editingId) : undefined;

  const [draft, setDraft] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);
  const finished = useRef(false);
  const initializedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!editingId) {
      initializedFor.current = null;
      return;
    }
    if (initializedFor.current !== editingId) {
      initializedFor.current = editingId;
      finished.current = false;
      setDraft(node?.text ?? '');
    }
    const raf = requestAnimationFrame(() => {
      textRef.current?.focus();
      textRef.current?.select();
    });
    return () => cancelAnimationFrame(raf);
  }, [editingId, node]);

  if (!editingId || !node || !geo) return null;

  const { tx, ty, scale } = transform;
  // 编辑框用 border-box（styles.css 的 `* { box-sizing: border-box }`），
  // 而 2px 边框不随 scale 缩放：内容区 = width - 24*scale - 4。
  // 节点矩形宽 = 文本宽 + 24，故这里补 4px 并整体左上偏移 2px，
  // 内容区才精确等于文本区，否则长行会在编辑态多折一行并被 overflow:hidden 裁掉。
  const BORDER = 2;
  const left = tx + geo.x * scale - BORDER;
  const top = ty + geo.y * scale - BORDER;

  const finish = (save: boolean) => {
    if (finished.current) return;
    finished.current = true;
    if (save && draft !== node.text) {
      executeCommand(createEditText(node.id, node.text, draft));
    }
    setEditing(null);
  };

  return (
    <textarea
      ref={textRef}
      className="node-editor"
      value={draft}
      spellCheck={false}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          finish(false);
        } else if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault();
          event.stopPropagation();
          finish(true);
        }
      }}
      onBlur={() => finish(true)}
      style={{
        left,
        top,
        width: geo.width * scale + BORDER * 2,
        height: geo.height * scale + BORDER * 2,
        fontSize: 14 * scale,
        lineHeight: `${20 * scale}px`,
        padding: `${8 * scale}px ${12 * scale}px`,
      }}
    />
  );
}
