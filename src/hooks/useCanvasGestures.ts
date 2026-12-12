import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { useMindStore } from '../store/useMindStore';
import { VIEW_PADDING_LEFT, type ViewTransform } from '../layout/view';

const MIN_SCALE = 0.2;
const MAX_SCALE = 3;

interface Params {
  stageRef: RefObject<HTMLDivElement | null>;
  transform: ViewTransform;
  /** 视口高度（stage 的 contentRect 高度），用于反推 viewport.y */
  viewportHeight: number;
  /** 根节点在世界坐标中的垂直中心，用于反推 viewport.y */
  rootCenterY: number;
}

export interface CanvasGestures {
  spaceHeld: boolean;
  panning: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function useCanvasGestures({
  stageRef,
  transform,
  viewportHeight,
  rootCenterY,
}: Params): CanvasGestures {
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [panning, setPanning] = useState(false);

  const spaceRef = useRef(false);
  const transformRef = useRef(transform);
  const metricsRef = useRef({ viewportHeight, rootCenterY });
  const dragRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);

  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);

  useEffect(() => {
    metricsRef.current = { viewportHeight, rootCenterY };
  }, [viewportHeight, rootCenterY]);

  // 空格按住 = 抓手模式；编辑/输入状态下不拦截
  useEffect(() => {
    const setSpace = (held: boolean) => {
      spaceRef.current = held;
      setSpaceHeld(held);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) return;
      const target = event.target as Element | null;
      if (target && target.closest('textarea, input, select, button')) return;
      if (useMindStore.getState().editingId) return;
      event.preventDefault();
      setSpace(true);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return;
      setSpace(false);
    };
    const onBlur = () => setSpace(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;

    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();

      const rect = element.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;

      const current = transformRef.current;
      const nextScale = clamp(
        current.scale * Math.exp(-event.deltaY * 0.0015),
        MIN_SCALE,
        MAX_SCALE,
      );
      if (Math.abs(nextScale - current.scale) < 1e-4) return;

      // 保持光标下的世界坐标不动
      const worldX = (pointerX - current.tx) / current.scale;
      const worldY = (pointerY - current.ty) / current.scale;
      const nextTx = pointerX - worldX * nextScale;
      const nextTy = pointerY - worldY * nextScale;

      const { viewportHeight: height, rootCenterY: centerY } = metricsRef.current;
      useMindStore.getState().setViewport({
        scale: nextScale,
        x: nextTx - VIEW_PADDING_LEFT,
        y: nextTy - height / 2 + centerY * nextScale,
      });
    };

    const onPointerDown = (event: PointerEvent) => {
      const isPanButton = event.button === 1 || (event.button === 0 && spaceRef.current);
      if (!isPanButton) return;
      const target = event.target as Element | null;
      if (target && target.closest('.node-editor')) return;

      // 捕获阶段拦截，避免空格拖拽时误选中节点
      event.preventDefault();
      event.stopPropagation();
      dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        // 合成事件或指针已释放时可能失败，不影响后续 move/up
      }
      setPanning(true);
    };

    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      event.preventDefault();

      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag.x = event.clientX;
      drag.y = event.clientY;

      const viewport = useMindStore.getState().viewport;
      useMindStore.getState().setViewport({
        scale: viewport.scale,
        x: viewport.x + dx,
        y: viewport.y + dy,
      });
    };

    const endPan = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      try {
        if (element.hasPointerCapture(event.pointerId)) {
          element.releasePointerCapture(event.pointerId);
        }
      } catch {
        // ignore
      }
      setPanning(false);
    };

    const onAuxClick = (event: MouseEvent) => {
      if (event.button === 1) event.preventDefault();
    };

    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('pointerdown', onPointerDown, true);
    element.addEventListener('pointermove', onPointerMove, { passive: false });
    element.addEventListener('pointerup', endPan);
    element.addEventListener('pointercancel', endPan);
    element.addEventListener('auxclick', onAuxClick);
    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('pointerdown', onPointerDown, true);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerup', endPan);
      element.removeEventListener('pointercancel', endPan);
      element.removeEventListener('auxclick', onAuxClick);
    };
  }, [stageRef]);

  return { spaceHeld, panning };
}
