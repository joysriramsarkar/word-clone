import { useState, useCallback } from "react";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readFile, writeFile } from "@tauri-apps/plugin-fs";
import { Editor as TipTapEditor } from '@tiptap/react';
import { Ribbon } from "./components/Ribbon";
import { Editor } from "./components/Editor";
import { useEditorStore } from "./store/useEditorStore";
import "./App.css";
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  AlignmentType, Table, TableRow, TableCell, WidthType,
} from "docx";

function parseHtmlToDocxChildren(html: string) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const children: (Paragraph | Table)[] = [];

  function nodeToRuns(el: Element): TextRun[] {
    const runs: TextRun[] = [];
    el.childNodes.forEach(node => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent ?? '';
        if (text) runs.push(new TextRun(text));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const child = node as Element;
        const tag = child.tagName.toLowerCase();
        const innerRuns = nodeToRuns(child);
        innerRuns.forEach(r => {
          const opts = (r as any).options ?? {};
          runs.push(new TextRun({
            ...opts,
            bold: opts.bold || tag === 'strong' || tag === 'b',
            italics: opts.italics || tag === 'em' || tag === 'i',
            underline: opts.underline || (tag === 'u' ? {} : undefined),
            strike: opts.strike || tag === 's',
          }));
        });
      }
    });
    return runs;
  }

  function getAlign(el: Element): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
    const style = (el as HTMLElement).style.textAlign;
    if (style === 'center') return AlignmentType.CENTER;
    if (style === 'right') return AlignmentType.RIGHT;
    if (style === 'justify') return AlignmentType.JUSTIFIED;
    return AlignmentType.LEFT;
  }

  // Flatten page wrapper divs (data-type="page") produced by PageNode before processing
  const flatNodes: Element[] = [];
  doc.body.childNodes.forEach(node => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    if (el.tagName.toLowerCase() === 'div' && el.getAttribute('data-type') === 'page') {
      el.childNodes.forEach(child => {
        if (child.nodeType === Node.ELEMENT_NODE) flatNodes.push(child as Element);
      });
    } else {
      flatNodes.push(el);
    }
  });

  flatNodes.forEach(el => {
    const tag = el.tagName.toLowerCase();

    if (tag === 'h1') {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: nodeToRuns(el), alignment: getAlign(el) }));
    } else if (tag === 'h2') {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: nodeToRuns(el), alignment: getAlign(el) }));
    } else if (tag === 'h3') {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: nodeToRuns(el), alignment: getAlign(el) }));
    } else if (tag === 'ul' || tag === 'ol') {
      el.querySelectorAll('li').forEach(li => {
        children.push(new Paragraph({ bullet: { level: 0 }, children: nodeToRuns(li), alignment: getAlign(li) }));
      });
    } else if (tag === 'table') {
      const rows: TableRow[] = [];
      el.querySelectorAll('tr').forEach(tr => {
        const cells: TableCell[] = [];
        tr.querySelectorAll('td, th').forEach(td => {
          cells.push(new TableCell({ children: [new Paragraph({ children: nodeToRuns(td) })] }));
        });
        if (cells.length) rows.push(new TableRow({ children: cells }));
      });
      if (rows.length) children.push(new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } }));
    } else if (tag !== 'hr') {
      // skip page-break HRs and any other void elements
      const runs = nodeToRuns(el);
      children.push(new Paragraph({ children: runs.length ? runs : [new TextRun('')], alignment: getAlign(el) }));
    }
  });

  return children.length ? children : [new Paragraph({ children: [new TextRun('')] })];
}

function App() {
  const [editor, setEditor] = useState<TipTapEditor | null>(null);
  const [currentFile, setCurrentFile] = useState<string | null>(null);
  const [fileName, setFileName] = useState("Document1");
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const { totalPages } = useEditorStore();

  const getDocTitle = () => currentFile
    ? currentFile.split('\\').pop()?.split('/').pop() ?? fileName
    : fileName;

  const buildAndSave = useCallback(async (filePath: string) => {
    // Read live HTML from the editor — avoids stale closure over content state
    const html = editor?.getHTML() ?? '';
    const docChildren = parseHtmlToDocxChildren(html);
    const doc = new Document({ sections: [{ children: docChildren }] });
    const buffer = await Packer.toBuffer(doc);
    await writeFile(filePath, new Uint8Array(buffer));
  }, [editor]);

  const handleSave = useCallback(async () => {
    try {
      let filePath = currentFile;
      if (!filePath) {
        const result = await save({
          defaultPath: fileName + ".docx",
          filters: [{ name: 'Word Document', extensions: ['docx'] }]
        });
        if (!result) return;
        filePath = result;
      }
      await buildAndSave(filePath);
      setCurrentFile(filePath);
      setFileName(filePath.split('\\').pop()?.split('/').pop()?.replace(/\.docx$/i, '') ?? fileName);
    } catch (err) {
      console.error("Failed to save file", err);
    }
  }, [currentFile, fileName, buildAndSave]);

  const handleSaveAs = useCallback(async () => {
    try {
      const result = await save({
        defaultPath: fileName + ".docx",
        filters: [{ name: 'Word Document', extensions: ['docx'] }]
      });
      if (!result) return;
      await buildAndSave(result);
      setCurrentFile(result);
      setFileName(result.split('\\').pop()?.split('/').pop()?.replace(/\.docx$/i, '') ?? fileName);
    } catch (err) {
      console.error("Failed to save file", err);
    }
  }, [fileName, buildAndSave]);

  const handleOpen = useCallback(async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [{ name: 'HTML Document', extensions: ['html', 'htm'] }]
      });
      if (selected && typeof selected === 'string') {
        const bytes = await readFile(selected);
        const text = new TextDecoder().decode(bytes);
        // Wrap raw HTML in a page node structure so TipTap accepts it
        const wrapped = `<div data-type="page">${text}</div>`;
        editor?.commands.setContent(wrapped);
        setCurrentFile(selected);
        setFileName(selected.split('\\').pop()?.split('/').pop()?.replace(/\.(html?)$/i, '') ?? 'Document');
      }
    } catch (err) {
      console.error("Failed to open file", err);
    }
  }, [editor]);

  const handleNew = useCallback(() => {
    editor?.commands.setContent('<div data-type="page"><p></p></div>');
    setCurrentFile(null);
    setFileName("Document1");
  }, [editor]);

  const commitRename = () => {
    const trimmed = renameValue.trim();
    if (trimmed) setFileName(trimmed);
    setIsRenaming(false);
  };

  const wordCount = editor?.storage.characterCount.words() || 0;
  const pageCount = totalPages;

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#f3f4f6]">
      <div className="bg-[#2b579a] text-white py-1 px-4 text-center select-none flex justify-between items-center h-8 relative z-20">
        <div className="flex space-x-2 w-1/4" />
        <div className="font-medium text-xs flex-1 text-center truncate flex items-center justify-center gap-1">
          {isRenaming ? (
            <input
              autoFocus
              className="bg-[#3e6db3] text-white text-xs px-2 py-0.5 rounded outline-none border border-white/40 w-48 text-center"
              value={renameValue}
              onChange={e => setRenameValue(e.target.value)}
              onBlur={commitRename}
              onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setIsRenaming(false); }}
            />
          ) : (
            <span
              className="cursor-pointer hover:underline truncate max-w-full block"
              onDoubleClick={() => { setRenameValue(fileName); setIsRenaming(true); }}
              title="Double-click to rename"
            >
              {getDocTitle()} - Shobdo Word Processor
            </span>
          )}
        </div>
        <div className="w-1/4" />
      </div>

      <Ribbon editor={editor} onSave={handleSave} onSaveAs={handleSaveAs} onOpen={handleOpen} onNew={handleNew} />
      <Editor setEditorInstance={setEditor} />

      <div className="bg-[#007acc] text-white text-[11px] py-1 px-4 flex justify-between items-center h-6 select-none z-20 overflow-hidden">
        <div className="flex space-x-4 whitespace-nowrap overflow-hidden">
          <div className="hover:bg-[#1f8dd6] px-1 cursor-pointer truncate">Page 1 of {pageCount}</div>
          <div className="hover:bg-[#1f8dd6] px-1 cursor-pointer truncate">{wordCount} words</div>
        </div>
        <div className="flex items-center space-x-4 whitespace-nowrap">
          <div className="hover:bg-[#1f8dd6] px-1 cursor-pointer">English (US)</div>
          <div className="hover:bg-[#1f8dd6] px-1 cursor-pointer">100%</div>
        </div>
      </div>
    </div>
  );
}

export default App;
