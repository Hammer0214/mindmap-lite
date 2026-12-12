import type { LayoutNode } from '../layout/layout';

interface Props {
  node: LayoutNode;
  selected: boolean;
  editing: boolean;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
  onToggleCollapse: (id: string) => void;
  onContextMenu: (id: string, x: number, y: number) => void;
}

const LINE_HEIGHT = 20;

export function NodeView({
  node,
  selected,
  editing,
  onSelect,
  onEdit,
  onToggleCollapse,
  onContextMenu,
}: Props) {
  const { x, y, width, height, lines } = node;
  const textBlock = lines.length * LINE_HEIGHT;
  const firstBaseline = y + (height - textBlock) / 2 + LINE_HEIGHT * 0.8;

  return (
    <g
      data-node-id={node.id}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onContextMenu(node.id, event.clientX, event.clientY);
      }}
    >
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={6}
        fill={selected ? '#e3f2fd' : '#ffffff'}
        stroke={selected ? '#1976d2' : '#b0bec5'}
        strokeWidth={selected ? 2 : 1}
        style={{ cursor: 'pointer' }}
        onPointerDown={(event) => {
          event.stopPropagation();
          onSelect(node.id);
        }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          onEdit(node.id);
        }}
      />

      {!editing && (
        <text x={x + 12} y={firstBaseline} fontSize={14} fill="#263238" pointerEvents="none">
          {lines.map((line, index) => (
            <tspan key={index} x={x + 12} dy={index === 0 ? 0 : LINE_HEIGHT}>
              {line}
            </tspan>
          ))}
        </text>
      )}

      {node.hasChildren && (
        <g
          style={{ cursor: 'pointer' }}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onToggleCollapse(node.id);
          }}
        >
          <circle
            cx={x + width}
            cy={y + height / 2}
            r={8}
            fill="#ffffff"
            stroke="#78909c"
            strokeWidth={1}
          />
          <text
            x={x + width}
            y={y + height / 2 + 4}
            textAnchor="middle"
            fontSize={12}
            fill="#455a64"
            pointerEvents="none"
          >
            {node.collapsed ? '+' : '−'}
          </text>
        </g>
      )}
    </g>
  );
}
