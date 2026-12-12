import { create } from 'zustand';
import { createEmptyDoc, type MindDoc } from '../model/types';
import type { Command } from '../commands/types';
import { readDraft } from '../fileio/draft';

export interface Viewport {
  scale: number;
  x: number;
  y: number;
}

export interface ContextMenuState {
  nodeId: string;
  x: number;
  y: number;
}

interface MindState {
  doc: MindDoc;
  filePath: string | null;
  dirty: boolean;
  selectedId: string | null;
  editingId: string | null;
  contextMenu: ContextMenuState | null;
  viewport: Viewport;
  undoStack: Command[];
  redoStack: Command[];
  notice: string | null;
  setDoc: (doc: MindDoc) => void;
  loadDoc: (doc: MindDoc, filePath: string | null) => void;
  setFilePath: (filePath: string | null) => void;
  setDirty: (dirty: boolean) => void;
  select: (id: string | null) => void;
  setEditing: (id: string | null) => void;
  openContextMenu: (menu: ContextMenuState) => void;
  closeContextMenu: () => void;
  setViewport: (viewport: Viewport) => void;
  setNotice: (notice: string | null) => void;
  executeCommand: (command: Command) => void;
  undo: () => void;
  redo: () => void;
}

const initialDoc = readDraft() ?? createEmptyDoc();

export const useMindStore = create<MindState>((set) => ({
  doc: initialDoc,
  filePath: null,
  dirty: false,
  selectedId: initialDoc.rootId,
  editingId: null,
  contextMenu: null,
  viewport: { scale: 1, x: 0, y: 0 },
  undoStack: [],
  redoStack: [],
  notice: null,
  setDoc: (doc) => set({ doc }),
  loadDoc: (doc, filePath) =>
    set({
      doc,
      filePath,
      dirty: false,
      selectedId: doc.rootId,
      editingId: null,
      contextMenu: null,
      viewport: { scale: 1, x: 0, y: 0 },
      undoStack: [],
      redoStack: [],
    }),
  setFilePath: (filePath) => set({ filePath }),
  setDirty: (dirty) => set({ dirty }),
  select: (id) => set({ selectedId: id }),
  setEditing: (id) =>
    set((state) => ({ editingId: id, contextMenu: id ? null : state.contextMenu })),
  openContextMenu: (menu) => set({ contextMenu: menu, editingId: null }),
  closeContextMenu: () => set({ contextMenu: null }),
  setViewport: (viewport) => set({ viewport }),
  setNotice: (notice) => set({ notice }),
  executeCommand: (command) => {
    command.do();
    set((state) => ({
      undoStack: [...state.undoStack, command],
      redoStack: [],
      dirty: true,
    }));
  },
  undo: () =>
    set((state) => {
      const command = state.undoStack[state.undoStack.length - 1];
      if (!command) return state;
      command.undo();
      return {
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [...state.redoStack, command],
        dirty: true,
      };
    }),
  redo: () =>
    set((state) => {
      const command = state.redoStack[state.redoStack.length - 1];
      if (!command) return state;
      command.do();
      return {
        redoStack: state.redoStack.slice(0, -1),
        undoStack: [...state.undoStack, command],
        dirty: true,
      };
    }),
}));
