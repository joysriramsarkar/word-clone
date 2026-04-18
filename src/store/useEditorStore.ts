import { create } from 'zustand';

export type MarginType = 'normal' | 'narrow' | 'moderate' | 'wide';
export type OrientationType = 'portrait' | 'landscape';
export type PageSizeType = 'A4' | 'letter' | 'legal';

interface EditorState {
  margins: MarginType;
  orientation: OrientationType;
  pageSize: PageSizeType;
  pageColor: string;
  totalPages: number;
  currentPage: number;
  currentFont: string;
  currentFontSize: string;
  setLayout: (layout: Partial<Omit<EditorState, 'setLayout'>>) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  margins: 'normal',
  orientation: 'portrait',
  pageSize: 'A4',
  pageColor: '#ffffff',
  totalPages: 1,
  currentPage: 1,
  currentFont: '',
  currentFontSize: '12',
  setLayout: (layout) => set((state) => ({ ...state, ...layout })),
}));
