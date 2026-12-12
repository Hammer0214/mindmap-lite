export interface MindNode {
  id: string;
  parentId: string | null;
  children: string[];
  text: string;
  collapsed: boolean;
}

export interface MindDoc {
  version: 1;
  rootId: string;
  nodes: Record<string, MindNode>;
}

export function createEmptyDoc(): MindDoc {
  return {
    version: 1,
    rootId: 'root',
    nodes: {
      root: {
        id: 'root',
        parentId: null,
        children: [],
        text: '中心主题',
        collapsed: false,
      },
    },
  };
}
