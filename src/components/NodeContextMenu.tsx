import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  addChildAndEdit,
  addSiblingAndEdit,
  deleteNode,
  startEditing,
  toggleNodeCollapse,
} from '../commands/nodeActions';
import { useMindStore, type ContextMenuState } from '../store/useMindStore';

interface MenuItem {
  key: string;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  run?: () => void;
  separator?: boolean;
}

interface Position {
  menu: ContextMenuState;
  left: number;
  top: number;
}

export function NodeContextMenu() {
  const menu = useMindStore((s) => s.contextMenu);
  const doc = useMindStore((s) => s.doc);
  const close = useMindStore((s) => s.closeContextMenu);
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position | null>(null);

  useLayoutEffect(() => {
    if (!menu || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPosition({
      menu,
      left: Math.max(8, Math.min(menu.x, window.innerWidth - rect.width - 8)),
      top: Math.max(8, Math.min(menu.y, window.innerHeight - rect.height - 8)),
    });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current?.contains(event.target as Node)) return;
      close();
    };
    const onWheel = () => close();
    const onBlur = () => close();
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('wheel', onWheel, true);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('wheel', onWheel, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [menu, close]);

  if (!menu) return null;
  const node = doc.nodes[menu.nodeId];
  if (!node) return null;

  const isRoot = !node.parentId;
  const act = (fn: () => void) => () => {
    close();
    fn();
  };
  const items: MenuItem[] = [
    { key: 'child', label: '新建子主题', shortcut: 'Tab', run: act(() => addChildAndEdit(node.id)) },
    {
      key: 'sibling-after',
      label: '新建同级（后）',
      shortcut: 'Enter',
      disabled: isRoot,
      run: act(() => addSiblingAndEdit(node.id, false)),
    },
    {
      key: 'sibling-before',
      label: '新建同级（前）',
      shortcut: 'Shift+Enter',
      disabled: isRoot,
      run: act(() => addSiblingAndEdit(node.id, true)),
    },
    { key: 'sep1', label: '', separator: true },
    { key: 'edit', label: '编辑文字', shortcut: 'F2', run: act(() => startEditing(node.id)) },
    {
      key: 'collapse',
      label: node.collapsed ? '展开子主题' : '折叠子主题',
      disabled: node.children.length === 0,
      run: act(() => toggleNodeCollapse(node.id)),
    },
    { key: 'sep2', label: '', separator: true },
    {
      key: 'delete',
      label: '删除节点及其子树',
      shortcut: 'Delete',
      disabled: isRoot,
      danger: true,
      run: act(() => deleteNode(node.id)),
    },
  ];

  const style =
    position?.menu === menu
      ? { left: position.left, top: position.top, visibility: 'visible' as const }
      : { left: menu.x, top: menu.y, visibility: 'hidden' as const };

  return (
    <div
      ref={ref}
      className="context-menu"
      style={style}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item) =>
        item.separator ? (
          <div key={item.key} className="context-separator" />
        ) : (
          <button
            key={item.key}
            type="button"
            className={item.danger ? 'context-item danger' : 'context-item'}
            disabled={item.disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={item.run}
          >
            <span>{item.label}</span>
            {item.shortcut && <span className="context-shortcut">{item.shortcut}</span>}
          </button>
        ),
      )}
    </div>
  );
}
