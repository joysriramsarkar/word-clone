import { useEditor, EditorContent, Editor as TipTapEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import { Color } from '@tiptap/extension-color';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import Highlight from '@tiptap/extension-highlight';
import { ResizableImage } from '../extensions/ResizableImage';
import Link from '@tiptap/extension-link';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import CharacterCount from '@tiptap/extension-character-count';
import { FontSize } from '../extensions/FontSize';
import { PageBreak } from '../extensions/PageBreak';
import { CustomDocument } from '../extensions/CustomDocument';
import { PageNode } from '../extensions/PageNode';
import { paginateView } from '../extensions/PaginationPlugin';
import { useEditorStore } from '../store/useEditorStore';

import { useEffect, useRef } from 'react';

interface EditorProps {
  setEditorInstance: (editor: TipTapEditor | null) => void;
}

export function Editor({ setEditorInstance }: EditorProps) {
  const { margins, orientation, pageSize, pageColor, setLayout } = useEditorStore();

  const pageHeightRef = useRef(1123);

  const editor = useEditor({
    extensions: [
      CustomDocument,
      PageNode,
      StarterKit.configure({ document: false }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      FontSize,
      FontFamily,
      Color,
      Superscript,
      Subscript,
      Highlight.configure({ multicolor: true }),
      ResizableImage,
      Link.configure({ openOnClick: false }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      CharacterCount,
      PageBreak,
    ],
    content: '<div data-type="page"><h1>Welcome to Shobdo</h1><p>Start typing your document here...</p></div>',
    onUpdate: ({ editor }) => {
      // No-op: App reads editor.getHTML() directly when saving
      void editor;
    },
    onSelectionUpdate: ({ editor }) => {
      const font = editor.getAttributes('textStyle').fontFamily ?? '';
      const size = (editor.getAttributes('textStyle').fontSize ?? '12px').replace('px', '');
      setLayout({ currentFont: font, currentFontSize: size });
    },
  });

  useEffect(() => {
    if (!editor) return;

    let w = 794, h = 1123;
    if (pageSize === 'letter') { w = 816; h = 1056; }
    if (pageSize === 'legal') { w = 816; h = 1344; }
    if (orientation === 'landscape') { const temp = w; w = h; h = temp; }

    let top = 96, right = 96, bottom = 96, left = 96;
    if (margins === 'narrow') { top = 48; right = 48; bottom = 48; left = 48; }
    if (margins === 'moderate') { top = 96; bottom = 96; left = 72; right = 72; }
    if (margins === 'wide') { top = 96; bottom = 96; left = 192; right = 192; }

    const contentHeight = h - top - bottom;
    pageHeightRef.current = contentHeight;

    // Inject CSS for .a4-page so each page node looks like a real page
    const styleId = 'a4-page-style';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      .ProseMirror {
        width: ${w}px;
        background: transparent;
        margin: 0 auto;
        padding: 32px 0;
      }
      .a4-page {
        width: ${w}px;
        min-height: ${h}px;
        padding: ${top}px ${right}px ${bottom}px ${left}px;
        background: ${pageColor};
        box-sizing: border-box;
        margin-bottom: 32px;
        filter: drop-shadow(0px 4px 6px rgba(0,0,0,0.15));
        border-top: 1px solid #d1d5db;
      }
    `;

    editor.setOptions({
      editorProps: {
        attributes: { class: 'focus:outline-none text-black text-sm' },
      },
    });

    const updatePages = () => {
      const pageNodes = editor.view.dom.querySelectorAll('.a4-page');
      const total = Math.max(1, pageNodes.length);

      try {
        const pos = editor.state.selection.head;
        const coords = editor.view.coordsAtPos(pos);
        let current = 1;
        pageNodes.forEach((el, idx) => {
          const rect = el.getBoundingClientRect();
          if (coords.top >= rect.top) current = idx + 1;
        });
        setLayout({ totalPages: total, currentPage: current });
      } catch {
        setLayout({ totalPages: total });
      }

      // Run pagination after DOM settles
      requestAnimationFrame(() => {
        paginateView(editor.view, pageHeightRef.current);
      });
    };

    editor.on('transaction', updatePages);
    const observer = new ResizeObserver(updatePages);
    observer.observe(editor.view.dom);
    setTimeout(updatePages, 100);

    return () => {
      editor.off('transaction', updatePages);
      observer.disconnect();
    };
  }, [editor, margins, orientation, pageSize, pageColor, setLayout]);

  useEffect(() => {
    setEditorInstance(editor);
  }, [editor, setEditorInstance]);


  return (
    <div className="flex-1 overflow-auto bg-[#e5e7eb] custom-scrollbar relative z-0">
      <div style={{ minWidth: '100%', width: 'max-content', display: 'flex', justifyContent: 'center' }} className="pb-20">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
