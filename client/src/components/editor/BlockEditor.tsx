import { useState, useEffect, useCallback } from 'react';
import { useDrop } from 'react-dnd';
import Editor from './Editor';
import { Block } from '../../store/pageStore';
import api from '../../utils/api';

interface BlockEditorProps {
  block: Block;
  pageId: string;
  onUpdate: (blockId: string, content: any) => void;
  onDelete: (blockId: string) => void;
  onOrderChange?: (blockId: string, newOrder: number) => void;
  index: number;
}

const BlockEditor = ({
  block,
  pageId,
  onUpdate,
  onDelete,
  onOrderChange,
  index,
}: BlockEditorProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const [localContent, setLocalContent] = useState(block.content);

  const [{ isOver }, drop] = useDrop({
    accept: 'block',
    drop: (draggedBlock: Block) => {
      if (draggedBlock.id !== block.id && onOrderChange) {
        onOrderChange(draggedBlock.id, block.order);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  useEffect(() => {
    setLocalContent(block.content);
  }, [block.content]);

  const handleContentChange = useCallback(
    (content: any) => {
      setLocalContent(content);
      onUpdate(block.id, content);
    },
    [block.id, onUpdate]
  );

  const getBlockStyles = () => {
    switch (block.type) {
      case 'HEADING_1':
        return 'text-3xl font-bold';
      case 'HEADING_2':
        return 'text-2xl font-semibold';
      case 'HEADING_3':
        return 'text-xl font-semibold';
      case 'CODE':
        return 'font-mono text-sm bg-muted p-4 rounded-md';
      case 'QUOTE':
        return 'border-l-4 border-primary pl-4 italic';
      default:
        return '';
    }
  };

  return (
    <div
      ref={drop}
      className={`group relative ${isOver ? 'border-t-2 border-primary' : ''}`}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsFocused(false);
        }
      }}
    >
      {isFocused && (
        <div className="absolute left-0 top-2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onDelete(block.id)}
            className="p-1 rounded hover:bg-destructive/10 text-destructive text-xs"
            title="Delete block"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      )}
      <div className={getBlockStyles()}>
        {block.type === 'CODE' ? (
          <Editor
            content={localContent}
            onChange={handleContentChange}
            placeholder="Enter code..."
          />
        ) : block.type === 'QUOTE' ? (
          <Editor
            content={localContent}
            onChange={handleContentChange}
            placeholder="Quote..."
          />
        ) : (
          <Editor
            content={localContent}
            onChange={handleContentChange}
            placeholder={
              block.type.startsWith('HEADING')
                ? `Heading ${block.type.slice(-1)}`
                : 'Type / for commands'
            }
          />
        )}
      </div>
    </div>
  );
};

export default BlockEditor;
