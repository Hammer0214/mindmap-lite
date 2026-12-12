import type { MouseEvent } from 'react';
import { useMindStore } from '../store/useMindStore';
import { newDocument, openDocument, saveAsDocument, saveDocument } from '../fileio/actions';
import { exportPng, exportSvg } from '../export/actions';

interface Props {
  scale: number;
}

export function Toolbar({ scale }: Props) {
  const undo = useMindStore((s) => s.undo);
  const redo = useMindStore((s) => s.redo);
  const canUndo = useMindStore((s) => s.undoStack.length > 0);
  const canRedo = useMindStore((s) => s.redoStack.length > 0);
  const filePath = useMindStore((s) => s.filePath);
  const dirty = useMindStore((s) => s.dirty);

  const keepFocus = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  const blurAfter = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.blur();
  };

  const fileName = filePath ? filePath.split(/[\\/]/).pop() : '未命名';

  return (
    <div className="toolbar">
      <strong className="brand">MindMap Lite</strong>
      <span className="filename" title={filePath ?? '尚未保存到文件'}>
        {fileName}
        {dirty && (
          <span className="dirty-dot" title="有未保存的修改">
            ●
          </span>
        )}
      </span>
      <div className="toolbar-actions">
        <button
          type="button"
          onClick={(event) => {
            void newDocument();
            blurAfter(event);
          }}
        >
          新建
        </button>
        <button
          type="button"
          onClick={(event) => {
            void openDocument();
            blurAfter(event);
          }}
        >
          打开
        </button>
        <button
          type="button"
          onClick={(event) => {
            void saveDocument();
            blurAfter(event);
          }}
        >
          保存
        </button>
        <button
          type="button"
          onClick={(event) => {
            void saveAsDocument();
            blurAfter(event);
          }}
        >
          另存为
        </button>
        <button
          type="button"
          onClick={(event) => {
            void exportSvg();
            blurAfter(event);
          }}
        >
          导出 SVG
        </button>
        <button
          type="button"
          onClick={(event) => {
            void exportPng();
            blurAfter(event);
          }}
        >
          导出 PNG
        </button>
        <button type="button" onMouseDown={keepFocus} onClick={undo} disabled={!canUndo}>
          撤销
        </button>
        <button type="button" onMouseDown={keepFocus} onClick={redo} disabled={!canRedo}>
          重做
        </button>
      </div>
      <span className="zoom">{Math.round(scale * 100)}%</span>
    </div>
  );
}
