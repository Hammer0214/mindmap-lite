import type { Viewport } from '../store/useMindStore';

/** 画布左边缘到根节点的固定留白（屏幕像素） */
export const VIEW_PADDING_LEFT = 80;

export interface ViewTransform {
  tx: number;
  ty: number;
  scale: number;
}

/**
 * 世界坐标 -> 屏幕坐标：screen = world * scale + t
 * 根节点始终在视口垂直居中，viewport.x/y 是用户平移的额外偏移。
 */
export function computeTransform(
  viewport: Viewport,
  viewportHeight: number,
  rootCenterY: number,
): ViewTransform {
  return {
    tx: VIEW_PADDING_LEFT + viewport.x,
    ty: viewportHeight / 2 - rootCenterY * viewport.scale + viewport.y,
    scale: viewport.scale,
  };
}
