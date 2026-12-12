import type { RefObject } from 'react';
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

/** 选中节点右上角的鼠标快捷按钮，供不用快捷键的用户加节点 / 打开菜单。 */
export function SelectionToolbar({ stageRef, result, transform, interactive }: Props) {
  const selectedId = useMindStore((s) => s.selectedId);
  const editingId = useMindStore((s) => s.editingId);
  const menuOpen = useMindStore((s) => s.contextMenu !== null);
  const openContextMenu = useMindStore((s) => s.openContextMenu);

  if (!interactive || !selectedId || editingId || menuOpen) return null;
  const node = result.nodes.find((item) => item.id === selectedId);
  const stageRect = stageRef.current?.getBoundingClientRect();
  if (!node || !stageRect) return null;

  const right = stageRect.left + transform.tx + (node.x + node.width) * transform.scale;
  const top = stageRect.top + transform.ty + node.y * transform.scale;

  return (
    <div className="selection-toolbar" style={{ left: right - 26, top: top - 30 }}>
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
        onClick={() => openContextMenu({ nodeId: selectedId, x: right + 6, y: top - 30 })}
      >
        ⋯
      </button>
    </div>
  );
}
