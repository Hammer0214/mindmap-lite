import type { LayoutResult } from '../layout/layout';
import type { ViewTransform } from '../layout/view';
import { useMindStore } from '../store/useMindStore';
import { createToggleCollapse } from '../commands';
import { NodeView } from './NodeView';

interface Props {
  result: LayoutResult;
  width: number;
  height: number;
  transform: ViewTransform;
}

export function Canvas({ result, width, height, transform }: Props) {
  const selectedId = useMindStore((s) => s.selectedId);
  const editingId = useMindStore((s) => s.editingId);
  const select = useMindStore((s) => s.select);
  const setEditing = useMindStore((s) => s.setEditing);
  const executeCommand = useMindStore((s) => s.executeCommand);
  const openContextMenu = useMindStore((s) => s.openContextMenu);
  const closeContextMenu = useMindStore((s) => s.closeContextMenu);

  return (
    <svg
      className="canvas"
      width={width}
      height={height}
      onPointerDown={(event) => {
        // 节点在自身 pointerdown 里 stopPropagation，所以能走到这里的只有空白处和连线
        if (event.button !== 0) return;
        closeContextMenu();
        select(null);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        closeContextMenu();
      }}
    >
      <g transform={`translate(${transform.tx}, ${transform.ty}) scale(${transform.scale})`}>
        <g fill="none" stroke="#90a4ae" strokeWidth={1.5}>
          {result.edges.map((edge) => (
            <path key={`${edge.fromId}->${edge.toId}`} d={edge.path} />
          ))}
        </g>
        {result.nodes.map((node) => (
          <NodeView
            key={node.id}
            node={node}
            selected={node.id === selectedId}
            editing={node.id === editingId}
            onSelect={select}
            onEdit={(id) => {
              select(id);
              setEditing(id);
            }}
            onToggleCollapse={(id) => executeCommand(createToggleCollapse(id))}
            onContextMenu={(id, x, y) => {
              select(id);
              openContextMenu({ nodeId: id, x, y });
            }}
          />
        ))}
      </g>
    </svg>
  );
}
