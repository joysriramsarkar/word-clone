import { useState } from 'react';
import { Editor } from '@tiptap/react';
import { useEditorStore, MarginType, OrientationType, PageSizeType } from '../store/useEditorStore';
import { 
  Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight, AlignJustify, 
  Save, FolderOpen, Scissors, Copy, Clipboard, Highlighter, Subscript, Superscript,
  List, ListOrdered, IndentDecrease, IndentIncrease, Type, Image, Table as TableIcon,
  Link as LinkIcon, FileText, FilePlus, SaveAll, PaintBucket
} from 'lucide-react';

interface RibbonProps {
  editor: Editor | null;
  onSave: () => void;
  onSaveAs: () => void;
  onOpen: () => void;
  onNew: () => void;
}

export function Ribbon({ editor, onSave, onSaveAs, onOpen, onNew }: RibbonProps) {
  const [activeTab, setActiveTab] = useState('Home');
  const { margins, orientation, pageSize, pageColor, currentFont, currentFontSize, setLayout } = useEditorStore();

  const loadAndSetFont = (fontFamily: string) => {
    if (!editor) return;
    // Lazy-load non-Bengali fonts from Google Fonts on demand
    const bengaliFonts = ['Noto Sans Bengali', 'Hind Siliguri', 'Mina', 'Baloo Da 2'];
    const systemFonts = ['Arial', 'Times New Roman', 'Courier New'];
    if (!bengaliFonts.includes(fontFamily) && !systemFonts.includes(fontFamily)) {
      const id = `gfont-${fontFamily.replace(/\s+/g, '-')}`;
      if (!document.getElementById(id)) {
        const link = document.createElement('link');
        link.id = id;
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontFamily)}:wght@400;700&display=swap`;
        document.head.appendChild(link);
      }
    }
    editor.chain().focus().setFontFamily(fontFamily).run();
  };

  if (!editor) {
    return <div className="h-36 bg-[#f3f4f6] border-b border-gray-300"></div>;
  }

  const tabs = ['File', 'Home', 'Insert', 'Design', 'Layout', 'References', 'Review', 'View'];

  return (
    <div className="flex flex-col bg-[#f3f4f6] border-b border-gray-300 shadow-sm select-none z-10 relative">
      {/* Top Menu Bar */}
      <div className="flex items-center px-1 pt-1 text-xs text-gray-700 border-b border-gray-200">
        <div 
          className="px-4 py-1.5 bg-[#2b579a] text-white rounded-t-sm cursor-pointer hover:bg-[#3e6db3] ml-1 mr-1"
          onClick={() => setActiveTab('File')}
        >
          File
        </div>
        {tabs.filter(t => t !== 'File').map(tab => (
          <div 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-t-sm cursor-pointer ${activeTab === tab ? 'bg-white font-semibold text-[#2b579a] border-t border-l border-r border-gray-200 -mb-px relative z-10' : 'hover:bg-gray-200 text-gray-600'}`}
          >
            {tab}
          </div>
        ))}
      </div>
      
      {/* Toolbar Area */}
      <div className="bg-white px-2 py-2 flex items-start h-24 shadow-[0_1px_3px_rgba(0,0,0,0.1)] overflow-x-auto custom-scrollbar">
        {activeTab === 'File' && (
           <div className="flex space-x-4 px-4 h-full items-center w-max">
              <button onClick={onNew} className="flex flex-col items-center justify-center p-2 hover:bg-gray-100 rounded min-w-[64px] border border-transparent hover:border-gray-200 transition-all">
                <FilePlus size={32} className="mb-1 text-[#2b579a]" strokeWidth={1.5} />
                <span className="text-xs text-gray-600 mt-1">New</span>
              </button>
              <button onClick={onOpen} className="flex flex-col items-center justify-center p-2 hover:bg-gray-100 rounded min-w-[64px] border border-transparent hover:border-gray-200 transition-all">
                <FolderOpen size={32} className="mb-1 text-[#2b579a]" strokeWidth={1.5} />
                <span className="text-xs text-gray-600 mt-1">Open</span>
              </button>
              <button onClick={onSave} className="flex flex-col items-center justify-center p-2 hover:bg-gray-100 rounded min-w-[64px] border border-transparent hover:border-gray-200 transition-all">
                <Save size={32} className="mb-1 text-[#2b579a]" strokeWidth={1.5} />
                <span className="text-xs text-gray-600 mt-1">Save</span>
              </button>
              <button onClick={onSaveAs} className="flex flex-col items-center justify-center p-2 hover:bg-gray-100 rounded min-w-[64px] border border-transparent hover:border-gray-200 transition-all">
                <SaveAll size={32} className="mb-1 text-[#2b579a]" strokeWidth={1.5} />
                <span className="text-xs text-gray-600 mt-1">Save As</span>
              </button>
           </div>
        )}

        {activeTab === 'Home' && (
          <div className="flex space-x-2 h-full w-max">
            {/* Clipboard section */}
            <div className="flex border-r border-gray-200 pr-2 h-full relative">
              <div className="flex items-center space-x-1 mt-1">
                <div 
                  className="flex flex-col items-center justify-center p-1 px-2 hover:bg-gray-100 cursor-pointer rounded border border-transparent hover:border-gray-200"
                  onClick={async () => {
                    try {
                      const items = await navigator.clipboard.read();
                      for (const item of items) {
                        if (item.types.includes('text/html')) {
                          const blob = await item.getType('text/html');
                          const html = await blob.text();
                          editor.commands.insertContent(html);
                          return;
                        }
                      }
                      // fallback to plain text
                      const text = await navigator.clipboard.readText();
                      editor.commands.insertContent(text);
                    } catch {
                      const text = await navigator.clipboard.readText().catch(() => '');
                      if (text) editor.commands.insertContent(text);
                    }
                  }}
                >
                  <Clipboard size={28} className="text-[#2b579a] mb-1" strokeWidth={1.5} />
                  <span className="text-[10px] text-gray-600">Paste</span>
                </div>
                <div className="flex flex-col justify-center space-y-1">
                  <button 
                    className="flex items-center space-x-1 px-1 hover:bg-gray-100 rounded text-gray-600"
                    onClick={async () => {
                      const selection = window.getSelection();
                      if (!selection || selection.isCollapsed) return;
                      const range = selection.getRangeAt(0);
                      const div = document.createElement('div');
                      div.appendChild(range.cloneContents());
                      const html = div.innerHTML;
                      const text = div.innerText;
                      try {
                        await navigator.clipboard.write([
                          new ClipboardItem({
                            'text/html': new Blob([html], { type: 'text/html' }),
                            'text/plain': new Blob([text], { type: 'text/plain' }),
                          })
                        ]);
                        editor.chain().focus().deleteSelection().run();
                      } catch {
                        document.execCommand('cut');
                      }
                    }}
                  >
                    <Scissors size={14} /> <span className="text-[10px]">Cut</span>
                  </button>
                  <button 
                    className="flex items-center space-x-1 px-1 hover:bg-gray-100 rounded text-gray-600"
                    onClick={async () => {
                      const selection = window.getSelection();
                      if (!selection || selection.isCollapsed) return;
                      const range = selection.getRangeAt(0);
                      const div = document.createElement('div');
                      div.appendChild(range.cloneContents());
                      const html = div.innerHTML;
                      const text = div.innerText;
                      try {
                        await navigator.clipboard.write([
                          new ClipboardItem({
                            'text/html': new Blob([html], { type: 'text/html' }),
                            'text/plain': new Blob([text], { type: 'text/plain' }),
                          })
                        ]);
                      } catch {
                        document.execCommand('copy');
                      }
                    }}
                  >
                    <Copy size={14} /> <span className="text-[10px]">Copy</span>
                  </button>
                </div>
              </div>
              <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Clipboard</div>
            </div>

            {/* Font section */}
            <div className="flex flex-col border-r border-gray-200 pr-2 pl-1 h-full relative">
              <div className="flex flex-col space-y-1 mt-1">
                <div className="flex items-center space-x-1">
                  <select 
                    className="border border-gray-300 rounded-sm px-2 py-0.5 text-xs bg-white w-32 focus:outline-[#2b579a] focus:border-[#2b579a]"
                    value={currentFont}
                    onChange={(e) => loadAndSetFont(e.target.value)}
                  >
                     {[
                      // --- বাংলা ফন্ট ---
                      { group: '— বাংলা ফন্ট —', disabled: true, value: '' },
                      { group: null, disabled: false, value: 'Noto Sans Bengali' },
                      { group: null, disabled: false, value: 'Hind Siliguri' },
                      { group: null, disabled: false, value: 'Mina' },
                      { group: null, disabled: false, value: 'Baloo Da 2' },
                      // --- ইংরেজি ফন্ট ---
                      { group: '— English Fonts —', disabled: true, value: '' },
                      { group: null, disabled: false, value: 'Arial' },
                      { group: null, disabled: false, value: 'Courier Prime' },
                      { group: null, disabled: false, value: 'Caveat' },
                      { group: null, disabled: false, value: 'EB Garamond' },
                      { group: null, disabled: false, value: 'Inter' },
                      { group: null, disabled: false, value: 'Lora' },
                      { group: null, disabled: false, value: 'Merriweather' },
                      { group: null, disabled: false, value: 'Montserrat' },
                      { group: null, disabled: false, value: 'Nunito' },
                      { group: null, disabled: false, value: 'Open Sans' },
                      { group: null, disabled: false, value: 'Oswald' },
                      { group: null, disabled: false, value: 'Playfair Display' },
                      { group: null, disabled: false, value: 'Poppins' },
                      { group: null, disabled: false, value: 'PT Sans' },
                      { group: null, disabled: false, value: 'PT Serif' },
                      { group: null, disabled: false, value: 'Raleway' },
                      { group: null, disabled: false, value: 'Roboto' },
                      { group: null, disabled: false, value: 'Source Sans 3' },
                      { group: null, disabled: false, value: 'Times New Roman' },
                      { group: null, disabled: false, value: 'Ubuntu' },
                    ].map((item, idx) =>
                      item.disabled
                        ? <option key={idx} disabled value="">{item.group}</option>
                        : <option key={item.value} value={item.value}>{item.value}</option>
                    )}
                  </select>
                  <select 
                    className="border border-gray-300 rounded-sm px-2 py-0.5 text-xs bg-white w-12 focus:outline-[#2b579a] focus:border-[#2b579a]"
                    value={currentFontSize}
                    onChange={(e) => editor.chain().focus().setFontSize(e.target.value + 'px').run()}
                  >
                    {[8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72].map(size => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center space-x-0.5">
                  <button onClick={() => editor.chain().focus().toggleBold().run()} className={`p-1 rounded-sm transition-colors border ${editor.isActive('bold') ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`} title="Bold">
                    <Bold size={14} />
                  </button>
                  <button onClick={() => editor.chain().focus().toggleItalic().run()} className={`p-1 rounded-sm transition-colors border ${editor.isActive('italic') ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`} title="Italic">
                    <Italic size={14} />
                  </button>
                  <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={`p-1 rounded-sm transition-colors border ${editor.isActive('underline') ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`} title="Underline">
                    <Underline size={14} />
                  </button>
                  <button onClick={() => editor.chain().focus().toggleStrike().run()} className={`p-1 rounded-sm transition-colors border ${editor.isActive('strike') ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`} title="Strikethrough">
                    <Strikethrough size={14} />
                  </button>
                  <div className="w-px h-4 bg-gray-300 mx-1"></div>
                  <button onClick={() => editor.chain().focus().toggleSubscript().run()} className={`p-1 rounded-sm transition-colors border ${editor.isActive('subscript') ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`} title="Subscript">
                    <Subscript size={14} />
                  </button>
                  <button onClick={() => editor.chain().focus().toggleSuperscript().run()} className={`p-1 rounded-sm transition-colors border ${editor.isActive('superscript') ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`} title="Superscript">
                    <Superscript size={14} />
                  </button>
                  <div className="w-px h-4 bg-gray-300 mx-1"></div>
                  <div className="relative flex items-center">
                    <button onClick={() => editor.chain().focus().toggleHighlight().run()} className={`p-1 rounded-sm border ${editor.isActive('highlight') ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700 flex items-center`}>
                       <Highlighter size={14} />
                    </button>
                    <button className="p-1 rounded-sm border border-transparent hover:bg-gray-100 text-gray-700 flex items-center">
                       <Type size={14} />
                       <div className="h-1 w-full bg-red-500 absolute bottom-0 left-0"></div>
                    </button>
                  </div>
                </div>
              </div>
              <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Font</div>
            </div>

            {/* Paragraph section */}
            <div className="flex flex-col border-r border-gray-200 pr-2 pl-1 h-full relative">
              <div className="flex flex-col space-y-1 mt-1">
                <div className="flex space-x-0.5">
                  <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={`p-1 rounded-sm border ${editor.isActive('bulletList') ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`}><List size={14} /></button>
                  <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={`p-1 rounded-sm border ${editor.isActive('orderedList') ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`}><ListOrdered size={14} /></button>
                  <div className="w-px h-4 bg-gray-300 mx-1 mt-1"></div>
                  <button className="p-1 rounded-sm hover:bg-gray-100 border border-transparent text-gray-700"><IndentDecrease size={14} /></button>
                  <button className="p-1 rounded-sm hover:bg-gray-100 border border-transparent text-gray-700"><IndentIncrease size={14} /></button>
                </div>
                <div className="flex space-x-0.5">
                  <button onClick={() => editor.chain().focus().setTextAlign('left').run()} className={`p-1 rounded-sm border ${editor.isActive({ textAlign: 'left' }) ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`}><AlignLeft size={14} /></button>
                  <button onClick={() => editor.chain().focus().setTextAlign('center').run()} className={`p-1 rounded-sm border ${editor.isActive({ textAlign: 'center' }) ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`}><AlignCenter size={14} /></button>
                  <button onClick={() => editor.chain().focus().setTextAlign('right').run()} className={`p-1 rounded-sm border ${editor.isActive({ textAlign: 'right' }) ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`}><AlignRight size={14} /></button>
                  <button onClick={() => editor.chain().focus().setTextAlign('justify').run()} className={`p-1 rounded-sm border ${editor.isActive({ textAlign: 'justify' }) ? 'bg-gray-200 border-gray-300 shadow-inner' : 'border-transparent hover:bg-gray-100'} text-gray-700`}><AlignJustify size={14} /></button>
                </div>
              </div>
              <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Paragraph</div>
            </div>

            {/* Styles section */}
            <div className="flex border-r border-gray-200 pr-2 pl-1 h-full relative overflow-hidden max-w-[300px]">
               <div className="flex space-x-1 mt-1 overflow-x-auto no-scrollbar pb-4 px-1">
                  <button onClick={() => editor.chain().focus().clearNodes().run()} className="border border-gray-300 rounded px-2 py-1 min-w-[70px] hover:bg-blue-50 focus:border-blue-500 bg-white shadow-sm flex flex-col items-center">
                     <span className="text-2xl text-gray-700 font-serif leading-none mt-1">AaBbCc</span>
                     <span className="text-[10px] text-gray-600 mt-2">Normal</span>
                  </button>
                  <button onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} className={`border ${editor.isActive('heading', { level: 1 }) ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white'} rounded px-2 py-1 min-w-[70px] hover:bg-blue-50 focus:border-blue-500 shadow-sm flex flex-col items-center`}>
                     <span className="text-2xl text-[#2b579a] font-serif leading-none mt-1">AaBbCc</span>
                     <span className="text-[10px] text-gray-600 mt-2">Heading 1</span>
                  </button>
                  <button onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={`border ${editor.isActive('heading', { level: 2 }) ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white'} rounded px-2 py-1 min-w-[70px] hover:bg-blue-50 focus:border-blue-500 shadow-sm flex flex-col items-center`}>
                     <span className="text-xl text-[#2b579a] font-serif leading-none mt-2">AaBbCc</span>
                     <span className="text-[10px] text-gray-600 mt-2">Heading 2</span>
                  </button>
               </div>
               <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Styles</div>
            </div>
          </div>
        )}

        {activeTab === 'Insert' && (
           <div className="flex space-x-4 px-2 h-full items-center w-max">
              <div className="flex border-r border-gray-200 pr-4 h-full pt-1 relative">
                 <button onClick={() => editor.chain().focus().setPageBreak().run()} className="flex flex-col items-center p-1 hover:bg-gray-100 rounded border border-transparent hover:border-gray-200 transition-all min-w-[50px]">
                    <FileText size={24} className="mb-1 text-[#2b579a]" strokeWidth={1.5} />
                    <span className="text-[10px] text-gray-600">Page Break</span>
                 </button>
                 <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Pages</div>
              </div>
              <div className="flex border-r border-gray-200 pr-4 h-full pt-1 relative">
                 <button onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} className="flex flex-col items-center p-1 hover:bg-gray-100 rounded border border-transparent hover:border-gray-200 transition-all min-w-[50px]">
                    <TableIcon size={24} className="mb-1 text-[#2b579a]" strokeWidth={1.5} />
                    <span className="text-[10px] text-gray-600">Table</span>
                 </button>
                 <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Tables</div>
              </div>
              <div className="flex border-r border-gray-200 pr-4 h-full pt-1 relative space-x-1">
                 <button className="flex flex-col items-center p-1 hover:bg-gray-100 rounded border border-transparent hover:border-gray-200 transition-all min-w-[50px]" onClick={() => {
                   const input = document.createElement('input');
                   input.type = 'file';
                   input.accept = 'image/*';
                   input.onchange = (e) => {
                     const file = (e.target as HTMLInputElement).files?.[0];
                     if (file) {
                       const reader = new FileReader();
                       reader.onload = (event) => {
                         editor.chain().focus().setImage({ src: event.target?.result as string }).run();
                       };
                       reader.readAsDataURL(file);
                     }
                   };
                   input.click();
                 }}>
                    <Image size={24} className="mb-1 text-[#2b579a]" strokeWidth={1.5} />
                    <span className="text-[10px] text-gray-600">Pictures</span>
                 </button>
                 <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Illustrations</div>
              </div>
              <div className="flex border-r border-gray-200 pr-4 h-full pt-1 relative">
                 <button onClick={() => {
                   const previousUrl = editor.getAttributes('link').href
                   const url = window.prompt('URL', previousUrl)
                   if (url === null) return
                   if (url === '') {
                     editor.chain().focus().extendMarkRange('link').unsetLink().run()
                     return
                   }
                   editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
                 }} className={`flex flex-col items-center p-1 hover:bg-gray-100 rounded border ${editor.isActive('link') ? 'border-gray-300 bg-gray-200' : 'border-transparent'} hover:border-gray-200 transition-all min-w-[50px]`}>
                    <LinkIcon size={24} className="mb-1 text-[#2b579a]" strokeWidth={1.5} />
                    <span className="text-[10px] text-gray-600">Link</span>
                 </button>
                 <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Links</div>
              </div>
           </div>
        )}

        {activeTab === 'Layout' && (
           <div className="flex space-x-4 px-2 h-full items-center w-max">
              <div className="flex border-r border-gray-200 pr-4 h-full pt-1 relative space-x-2">
                 
                 <div className="flex flex-col items-center">
                   <div className="text-[10px] text-gray-600 mb-1">Margins</div>
                   <select 
                     value={margins} 
                     onChange={(e) => setLayout({ margins: e.target.value as MarginType })}
                     className="border border-gray-300 rounded px-2 py-1 text-xs bg-white w-24 focus:outline-[#2b579a]"
                   >
                     <option value="normal">Normal</option>
                     <option value="narrow">Narrow</option>
                     <option value="moderate">Moderate</option>
                     <option value="wide">Wide</option>
                   </select>
                 </div>

                 <div className="flex flex-col items-center">
                   <div className="text-[10px] text-gray-600 mb-1">Orientation</div>
                   <select 
                     value={orientation} 
                     onChange={(e) => setLayout({ orientation: e.target.value as OrientationType })}
                     className="border border-gray-300 rounded px-2 py-1 text-xs bg-white w-28 focus:outline-[#2b579a]"
                   >
                     <option value="portrait">Portrait</option>
                     <option value="landscape">Landscape</option>
                   </select>
                 </div>

                 <div className="flex flex-col items-center">
                   <div className="text-[10px] text-gray-600 mb-1">Size</div>
                   <select 
                     value={pageSize} 
                     onChange={(e) => setLayout({ pageSize: e.target.value as PageSizeType })}
                     className="border border-gray-300 rounded px-2 py-1 text-xs bg-white w-24 focus:outline-[#2b579a]"
                   >
                     <option value="A4">A4</option>
                     <option value="letter">Letter</option>
                     <option value="legal">Legal</option>
                   </select>
                 </div>

                 <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Page Setup</div>
              </div>
           </div>
        )}

        {activeTab === 'Design' && (
           <div className="flex space-x-4 px-2 h-full items-center w-max">
              <div className="flex border-r border-gray-200 pr-4 h-full pt-1 relative space-x-2">
                 
                 <div className="flex flex-col items-center">
                   <div className="text-[10px] text-gray-600 mb-1 flex items-center"><PaintBucket size={12} className="mr-1 text-[#2b579a]" /> Page Color</div>
                   <div className="flex items-center space-x-2">
                     <input 
                       type="color" 
                       value={pageColor} 
                       onChange={(e) => setLayout({ pageColor: e.target.value })}
                       className="w-8 h-6 p-0 border-0 cursor-pointer"
                       title="Choose Page Color"
                     />
                     <button 
                       onClick={() => setLayout({ pageColor: '#ffffff' })}
                       className="text-xs border border-gray-300 rounded px-2 py-1 hover:bg-gray-100"
                     >
                       No Color
                     </button>
                   </div>
                 </div>

                 <div className="text-center text-[10px] text-gray-400 font-medium absolute bottom-0.5 w-full left-0">Page Background</div>
              </div>
           </div>
        )}

        {/* Other tabs placeholder */}
        {['References', 'Review', 'View'].includes(activeTab) && (
          <div className="flex h-full items-center justify-center w-full text-gray-400 text-sm">
            {activeTab} options will be available soon.
          </div>
        )}
      </div>
    </div>
  );
}
