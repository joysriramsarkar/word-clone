import { NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import Image from '@tiptap/extension-image';
import { NodeViewProps } from '@tiptap/core';
import { useRef, MouseEvent } from 'react';

const ResizableImageNode = (props: NodeViewProps) => {
  const { node, updateAttributes, selected } = props;
  const { src, alt, title, width, height, align, wrap } = node.attrs;

  const imgRef = useRef<HTMLImageElement>(null);
  
  const handleMouseDown = (e: MouseEvent, position: string) => {
    e.preventDefault();
    
    const startX = e.pageX;
    const startWidth = imgRef.current?.clientWidth || 0;
    const startHeight = imgRef.current?.clientHeight || 0;
    const ratio = startHeight ? startWidth / startHeight : 1;

    const onMouseMove = (moveEvent: globalThis.MouseEvent) => {
      let newWidth = startWidth;
      
      if (position.includes('right')) {
        newWidth = startWidth + (moveEvent.pageX - startX);
      } else if (position.includes('left')) {
        newWidth = startWidth - (moveEvent.pageX - startX);
      }
      
      if (newWidth < 50) newWidth = 50;
      
      updateAttributes({ width: newWidth, height: newWidth / ratio });
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  let alignStyle: React.CSSProperties = {};
  if (wrap === 'float-left') alignStyle = { float: 'left', margin: '0 1em 1em 0' };
  else if (wrap === 'float-right') alignStyle = { float: 'right', margin: '0 0 1em 1em' };
  else if (align === 'center') alignStyle = { margin: '0 auto', display: 'table' };

  return (
    <NodeViewWrapper 
      as="span"
      draggable={true}
      data-drag-handle
      style={{ 
        position: 'relative',
        display: wrap === 'float-left' || wrap === 'float-right' ? 'block' : 'inline-block',
        clear: wrap === 'break' ? 'both' : 'none',
        cursor: 'move',
        ...alignStyle 
      }} 
      className={`resizable-image-wrapper ${selected ? 'outline outline-2 outline-blue-500 outline-offset-1' : ''}`}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        title={title}
        style={{ 
          width: width ? `${width}px` : 'auto', 
          height: height ? `${height}px` : 'auto',
          maxWidth: '100%',
          display: 'block',
          pointerEvents: 'none', // prevent img from swallowing mouse events
        }}
      />
      
      {selected && (
        <>
           {/* Resize Handles */}
           <div 
             className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-blue-500 border border-white cursor-nwse-resize z-10 rounded-full shadow" 
             style={{ cursor: 'nwse-resize' }}
             onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'top-left'); }} 
           />
           <div 
             className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-blue-500 border border-white cursor-nesw-resize z-10 rounded-full shadow" 
             style={{ cursor: 'nesw-resize' }}
             onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'top-right'); }} 
           />
           <div 
             className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-blue-500 border border-white cursor-nesw-resize z-10 rounded-full shadow" 
             style={{ cursor: 'nesw-resize' }}
             onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'bottom-left'); }} 
           />
           <div 
             className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-blue-500 border border-white cursor-nwse-resize z-10 rounded-full shadow" 
             style={{ cursor: 'nwse-resize' }}
             onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'bottom-right'); }} 
           />
           
           {/* Wrapping Toolbar */}
           <div 
             className="absolute top-full left-1/2 -translate-x-1/2 mt-2 bg-white border border-gray-200 shadow-md rounded flex gap-1 p-1 z-20 whitespace-nowrap"
             contentEditable={false}
             onMouseDown={(e) => e.stopPropagation()}
           >
              <button 
                onClick={(e) => { e.preventDefault(); updateAttributes({ wrap: 'inline', align: 'left' }); }} 
                className={`px-2 py-1 text-[10px] rounded ${wrap === 'inline' && align !== 'center' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                title="Inline"
              >
                Inline
              </button>
              <button 
                onClick={(e) => { e.preventDefault(); updateAttributes({ wrap: 'break', align: 'center' }); }} 
                className={`px-2 py-1 text-[10px] rounded ${align === 'center' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                title="Center"
              >
                Center
              </button>
              <button 
                onClick={(e) => { e.preventDefault(); updateAttributes({ wrap: 'float-left', align: 'left' }); }} 
                className={`px-2 py-1 text-[10px] rounded ${wrap === 'float-left' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                title="Wrap Left"
              >
                Left Wrap
              </button>
              <button 
                onClick={(e) => { e.preventDefault(); updateAttributes({ wrap: 'float-right', align: 'left' }); }} 
                className={`px-2 py-1 text-[10px] rounded ${wrap === 'float-right' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                title="Wrap Right"
              >
                Right Wrap
              </button>
           </div>
        </>
      )}
    </NodeViewWrapper>
  );
};

export const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: element => element.getAttribute('width'),
        renderHTML: attributes => {
          if (!attributes.width) return {};
          return { width: attributes.width };
        },
      },
      height: {
        default: null,
        parseHTML: element => element.getAttribute('height'),
        renderHTML: attributes => {
          if (!attributes.height) return {};
          return { height: attributes.height };
        },
      },
      align: {
        default: 'left',
        parseHTML: element => element.getAttribute('data-align') || 'left',
        renderHTML: attributes => {
          if (!attributes.align) return {};
          return { 'data-align': attributes.align };
        },
      },
      wrap: {
        default: 'inline',
        parseHTML: element => element.getAttribute('data-wrap') || 'inline',
        renderHTML: attributes => {
          if (!attributes.wrap) return {};
          return { 'data-wrap': attributes.wrap };
        },
      }
    };
  },
  
  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageNode);
  },
});
