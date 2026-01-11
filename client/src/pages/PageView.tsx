import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usePageStore } from '../store/pageStore';
import { useWorkspaceStore } from '../store/workspaceStore';
import BlockEditor from '../components/editor/BlockEditor';
import { Block } from '../store/pageStore';
import { useDrag } from 'react-dnd';

const PageView = () => {
  const { workspaceId, pageId } = useParams<{ workspaceId: string; pageId: string }>();
  const navigate = useNavigate();
  const { page, fetchPage, updatePage, updateBlock, deleteBlock, createBlock, updateBlockOrder } =
    usePageStore();
  const { fetchWorkspace, currentWorkspace } = useWorkspaceStore();
  const [pageTitle, setPageTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (pageId) {
      fetchPage(pageId);
    }
    if (workspaceId) {
      fetchWorkspace(workspaceId);
    }
  }, [pageId, workspaceId, fetchPage, fetchWorkspace]);

  useEffect(() => {
    if (page) {
      setPageTitle(page.title);
    }
  }, [page]);

  // Auto-save page title with debouncing
  useEffect(() => {
    if (!page || pageTitle === page.title) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    setIsSaving(true);
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await updatePage(page.id, { title: pageTitle });
        setIsSaving(false);
      } catch (error) {
        console.error('Failed to save page title:', error);
        setIsSaving(false);
      }
    }, 1000);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [pageTitle, page, updatePage]);

  // Auto-save block with debouncing
  const handleBlockUpdate = useCallback(
    async (blockId: string, content: any) => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      setIsSaving(true);
      saveTimeoutRef.current = setTimeout(async () => {
        try {
          await updateBlock(blockId, { content });
          setIsSaving(false);
        } catch (error) {
          console.error('Failed to save block:', error);
          setIsSaving(false);
        }
      }, 1000);
    },
    [updateBlock]
  );

  const handleBlockDelete = useCallback(
    async (blockId: string) => {
      try {
        await deleteBlock(blockId);
      } catch (error) {
        console.error('Failed to delete block:', error);
      }
    },
    [deleteBlock]
  );

  const handleAddBlock = useCallback(
    async (type: string = 'PARAGRAPH') => {
      if (!page) return;

      const newOrder = page.blocks.length > 0 
        ? Math.max(...page.blocks.map(b => b.order)) + 1 
        : 0;

      try {
        await createBlock(page.id, type, { type: 'doc', content: [] }, newOrder);
      } catch (error) {
        console.error('Failed to create block:', error);
      }
    },
    [page, createBlock]
  );

  const handleBlockOrderChange = useCallback(
    async (blockId: string, newOrder: number) => {
      if (!page) return;

      const updates = page.blocks.map((block, index) => ({
        id: block.id,
        order: block.id === blockId ? newOrder : index,
      }));

      try {
        await updateBlockOrder(updates);
      } catch (error) {
        console.error('Failed to update block order:', error);
      }
    },
    [page, updateBlockOrder]
  );

  const handleExportMarkdown = () => {
    if (!page) return;

    let markdown = `# ${page.title}\n\n`;

    page.blocks.forEach((block) => {
      const content = block.content;
      if (typeof content === 'object' && content.content) {
        // Simple markdown conversion (you can enhance this)
        const text = extractTextFromContent(content);
        
        switch (block.type) {
          case 'HEADING_1':
            markdown += `# ${text}\n\n`;
            break;
          case 'HEADING_2':
            markdown += `## ${text}\n\n`;
            break;
          case 'HEADING_3':
            markdown += `### ${text}\n\n`;
            break;
          case 'CODE':
            markdown += `\`\`\`\n${text}\n\`\`\`\n\n`;
            break;
          case 'QUOTE':
            markdown += `> ${text}\n\n`;
            break;
          default:
            markdown += `${text}\n\n`;
        }
      }
    });

    // Download as file
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${page.title.replace(/[^a-z0-9]/gi, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const extractTextFromContent = (content: any): string => {
    if (typeof content === 'string') return content;
    if (content.text) return content.text;
    if (content.content && Array.isArray(content.content)) {
      return content.content
        .map((node: any) => {
          if (node.type === 'text') {
            return node.text || '';
          }
          if (node.content) {
            return extractTextFromContent(node);
          }
          return '';
        })
        .filter(Boolean)
        .join(' ');
    }
    return '';
  };

  if (!page) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground">Loading page...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <input
            type="text"
            value={pageTitle}
            onChange={(e) => setPageTitle(e.target.value)}
            className="text-4xl font-bold bg-transparent border-none outline-none w-full focus:outline-none"
            placeholder="Untitled"
          />
          <div className="flex items-center gap-2">
            {isSaving && (
              <span className="text-xs text-muted-foreground">Saving...</span>
            )}
            <button
              onClick={handleExportMarkdown}
              className="px-3 py-1 text-sm border border-border rounded-md hover:bg-accent transition-colors"
            >
              Export MD
            </button>
          </div>
        </div>
      </div>

      {/* Blocks */}
      <div className="space-y-2">
        {page.blocks.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground mb-4">This page is empty</p>
            <button
              onClick={() => handleAddBlock('PARAGRAPH')}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
            >
              Add a block
            </button>
          </div>
        ) : (
          page.blocks.map((block, index) => (
            <DraggableBlock
              key={block.id}
              block={block}
              pageId={page.id}
              onUpdate={handleBlockUpdate}
              onDelete={handleBlockDelete}
              onOrderChange={handleBlockOrderChange}
              index={index}
            />
          ))
        )}
      </div>

      {/* Add block button */}
      {page.blocks.length > 0 && (
        <button
          onClick={() => handleAddBlock('PARAGRAPH')}
          className="mt-4 px-4 py-2 text-sm text-muted-foreground border border-dashed border-border rounded-md hover:bg-accent transition-colors"
        >
          + Add block
        </button>
      )}
    </div>
  );
};

// Draggable wrapper component
interface DraggableBlockProps {
  block: Block;
  pageId: string;
  onUpdate: (blockId: string, content: any) => void;
  onDelete: (blockId: string) => void;
  onOrderChange?: (blockId: string, newOrder: number) => void;
  index: number;
}

const DraggableBlock = ({
  block,
  pageId,
  onUpdate,
  onDelete,
  onOrderChange,
  index,
}: DraggableBlockProps) => {
  const [{ isDragging }, drag] = useDrag({
    type: 'block',
    item: block,
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  return (
    <div
      ref={drag}
      className={`${isDragging ? 'opacity-50' : 'opacity-100'} cursor-move`}
    >
      <BlockEditor
        block={block}
        pageId={pageId}
        onUpdate={onUpdate}
        onDelete={onDelete}
        onOrderChange={onOrderChange}
        index={index}
      />
    </div>
  );
};

export default PageView;
