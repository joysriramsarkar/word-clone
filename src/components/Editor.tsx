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
import Image from '@tiptap/extension-image';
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
import { useEditorStore } from '../store/useEditorStore';

import { useEffect } from 'react';

interface EditorProps {
  setEditorInstance: (editor: TipTapEditor | null) => void;
  content: string;
  setContent: (content: string) => void;
}

export function Editor({ setEditorInstance, content, setContent }: EditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      FontSize,
      FontFamily,
      Color,
      Superscript,
      Subscript,
      Highlight.configure({ multicolor: true }),
      Image,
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
    content: content,
    onUpdate: ({ editor }) => {
      setContent(editor.getHTML());
    },
  });

  const { margins, orientation, pageSize, setLayout } = useEditorStore();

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

    const gap = 32;
    const patternHeight = h + gap;

    const styleStr = `
      width: ${w}px;
      min-height: ${patternHeight}px;
      padding: ${top + gap}px ${right}px ${bottom}px ${left}px;
      background-image: 
        linear-gradient(to bottom, transparent 0, transparent ${gap}px, white ${gap}px, white ${patternHeight}px),
        linear-gradient(to bottom, transparent 0, transparent ${gap - 1}px, #d1d5db ${gap - 1}px, #d1d5db ${gap}px, transparent ${gap}px, transparent ${patternHeight}px);
      background-size: 100% ${patternHeight}px;
      background-color: #e5e7eb;
      margin: 0 auto;
      border: none;
      box-shadow: none;
      filter: drop-shadow(0px 4px 6px rgba(0,0,0,0.15));
    `;

    editor.setOptions({
      editorProps: {
        attributes: {
          class: 'focus:outline-none text-black text-sm',
          style: styleStr,
        },
      },
    });

    const updatePages = () => {
      const dom = editor.view.dom;
      const scrollHeight = dom.scrollHeight;
      const total = Math.max(1, Math.ceil(scrollHeight / patternHeight));
      
      try {
         const pos = editor.state.selection.head;
         const coords = editor.view.coordsAtPos(pos);
         const editorRect = dom.getBoundingClientRect();
         const relativeY = coords.top - editorRect.top + dom.scrollTop;
         const current = Math.max(1, Math.ceil((relativeY + 1) / patternHeight));
         
         setLayout({ totalPages: total, currentPage: current });
      } catch(e) {
         setLayout({ totalPages: total });
      }
    };

    editor.on('transaction', updatePages);
    const observer = new ResizeObserver(updatePages);
    observer.observe(editor.view.dom);

    // Initial check
    setTimeout(updatePages, 100);

    return () => {
      editor.off('transaction', updatePages);
      observer.disconnect();
    };
  }, [editor, margins, orientation, pageSize, setLayout]);

  useEffect(() => {
    setEditorInstance(editor);
  }, [editor, setEditorInstance]);

  useEffect(() => {
    if (editor && editor.getHTML() !== content) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  return (
    <div className="flex-1 overflow-y-auto bg-[#e5e7eb] flex justify-center pb-20 custom-scrollbar relative z-0">
      <EditorContent editor={editor} />
    </div>
  );
}
