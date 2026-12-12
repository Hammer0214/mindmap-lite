import { useLayoutEffect, useState, type RefObject } from 'react';
import { addChildAndEdit } from '../commands/nodeActions';
import type { LayoutResult } from '../layout/layout';
import type { ViewTransform } from '../layout/view';
import { useMindStore } from '../store/useMindStore';

interface Props {
  stageRef: RefObject<HTMLDivElement | null>;
  result: LayoutResult;
  transform: ViewTransform;
  interactive: boolean;
}

interface Placement {
  /** 按钮组左上角（相对视口） */
  left: number;
  top: number;
  /** 节点右上角（相对视口），给右键菜单当锚点 */
  anchorX: number;
  anchorY: number;
}

/** 选中节点右上角的鼠标快捷按钮，供不用快捷键的用户加节点 / 打开菜单。 */
export function SelectionToolbar({ stageRef, result, transform, interactive }: Props) {
  const selectedId = useMindStore((s) => s.selectedId);
  const editingId = useMindStore((s) => s.editingId);
  const menuOpen = useMindStore((s) => s.contextMenu !== null);
  const openContextMenu = useMindStore((s) => s.openContextMenu);
  const [placement, setPlacement] = useState<Placement | null>(null);

  const visible = interactive && Boolean(selectedId) && !editingId && !menuOpen;

  // 位置依赖真实 DOM 布局，放到 effect 里算：渲染期读 ref 会拿到挂载首帧的 null，
  // 而 ref 变为可用不会触发重渲染，只能靠别的 state 变更"碰巧"刷新。
  useLayoutEffect(() => {
    if (!visible || !selectedId) {
      setPlacement(null);
      return;
    }
    const node = result.nodes.find((item) => item.id === selectedId);
    const stageRect = stageRef.current?.getBoundingClientRect();
    if (!node || !stageRect) {
      setPlacement(null);
      return;
    }
    const anchorX = stageRect.left + transform.tx + (node.x + node.width) * transform.scale;
    const anchorY = stageRect.top + transform.ty + node.y * transform.scale;
    setPlacement({ left: anchorX - 26, top: anchorY - 30, anchorX, anchorY });
  }, [visible, selectedId, result, transform, stageRef]);

  if (!visible || !selectedId || !placement) return null;

  return (
    <div className="selection-toolbar" style={{ left: placement.left, top: placement.top }}>
      <button
        type="button"
        title="新建子主题（Tab）"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => addChildAndEdit(selectedId)}
      >
        +
      </button>
      <button
        type="button"
        title="更多操作（右键菜单）"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() =>
          openContextMenu({
            nodeId: selectedId,
            x: placement.anchorX + 6,
            y: placement.anchorY - 30,
          })
        }
      >
        ⋯
      </button>
    </div>
  );
}
