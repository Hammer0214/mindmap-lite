import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from './components/Canvas';
import { Toolbar } from './components/Toolbar';
import { EditorOverlay } from './components/EditorOverlay';
import { NodeContextMenu } from './components/NodeContextMenu';
import { SelectionToolbar } from './components/SelectionToolbar';
import { useKeyboard } from './hooks/useKeyboard';
import { useCanvasGestures } from './hooks/useCanvasGestures';
import { layout } from './layout/layout';
import { computeTransform } from './layout/view';
import { useMindStore } from './store/useMindStore';
import { writeDraft } from './fileio/draft';
import { openStartupDocument } from './fileio/actions';

export default function App() {
  useKeyboard();

  const stageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1200, height: 760 });
  const doc = useMindStore((s) => s.doc);
  const viewport = useMindStore((s) => s.viewport);
  const notice = useMindStore((s) => s.notice);

  const result = useMemo(() => layout(doc), [doc]);

  const rootCenterY = useMemo(() => {
    const root = result.nodes.find((node) => node.id === doc.rootId);
    return root ? root.y + root.height / 2 : 0;
  }, [result, doc.rootId]);

  const transform = useMemo(
    () => computeTransform(viewport, size.height, rootCenterY),
    [viewport, size.height, rootCenterY],
  );

  const { spaceHeld, panning } = useCanvasGestures({
    stageRef,
    transform,
    viewportHeight: size.height,
    rootCenterY,
  });

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect;
      setSize({ width: rect.width, height: rect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // 草稿自动保存，500ms 防抖
  useEffect(() => {
    const timer = window.setTimeout(() => writeDraft(doc), 500);
    return () => window.clearTimeout(timer);
  }, [doc]);

  // 关闭窗口前立即落盘，避免丢掉最后 500ms 内的编辑
  useEffect(() => {
    const flush = () => writeDraft(doc);
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, [doc]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => useMindStore.getState().setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Windows“打开方式”启动时，Rust 侧会预载文件；这里只消费一次。
  useEffect(() => {
    void openStartupDocument();
  }, []);

  const stageClassName = ['stage', spaceHeld ? 'can-pan' : '', panning ? 'panning' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className="app">
      <Toolbar scale={viewport.scale} />
      <div className={stageClassName} ref={stageRef}>
        <Canvas result={result} width={size.width} height={size.height} transform={transform} />
        <EditorOverlay result={result} transform={transform} />
        <SelectionToolbar
          stageRef={stageRef}
          result={result}
          transform={transform}
          interactive={!spaceHeld && !panning}
        />
        <NodeContextMenu />
        {notice && <div className="notice">{notice}</div>}
      </div>
    </div>
  );
}
