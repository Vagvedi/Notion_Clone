import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWorkspaceStore } from '../store/workspaceStore';
import { usePageStore } from '../store/pageStore';

const WorkspaceView = () => {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const { currentWorkspace, fetchWorkspace, isLoading } = useWorkspaceStore();
  const { createPage } = usePageStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [pageTitle, setPageTitle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (workspaceId) {
      fetchWorkspace(workspaceId);
    }
  }, [workspaceId, fetchWorkspace]);

  useEffect(() => {
    if (currentWorkspace) {
      useWorkspaceStore.getState().setCurrentWorkspace(currentWorkspace);
    }
  }, [currentWorkspace]);

  const handleCreatePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!pageTitle.trim()) {
      setError('Page title is required');
      return;
    }

    if (!workspaceId || !currentWorkspace) return;

    try {
      const page = await createPage(pageTitle.trim(), workspaceId);
      setShowCreateModal(false);
      setPageTitle('');
      navigate(`/workspaces/${workspaceId}/pages/${page.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create page');
    }
  };

  if (isLoading || !currentWorkspace) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground">Loading workspace...</div>
      </div>
    );
  }

  const renderPages = (pages: any[], parentId?: string) => {
    const filtered = pages.filter((p) => p.parentId === parentId);
    if (filtered.length === 0) return null;

    return (
      <ul className="ml-4 space-y-1">
        {filtered.map((page) => (
          <li key={page.id}>
            <div
              onClick={() =>
                navigate(`/workspaces/${workspaceId}/pages/${page.id}`)
              }
              className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-accent cursor-pointer group"
            >
              {page.icon ? (
                <span className="text-lg">{page.icon}</span>
              ) : (
                <svg
                  className="w-4 h-4 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              )}
              <span className="flex-1 text-sm">{page.title}</span>
              {page._count && page._count.children > 0 && (
                <span className="text-xs text-muted-foreground">
                  {page._count.children}
                </span>
              )}
            </div>
            {renderPages(pages, page.id)}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            {currentWorkspace.icon && (
              <span className="text-4xl">{currentWorkspace.icon}</span>
            )}
            <h1 className="text-3xl font-bold">{currentWorkspace.name}</h1>
          </div>
          {currentWorkspace.description && (
            <p className="text-muted-foreground">{currentWorkspace.description}</p>
          )}
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
        >
          + New Page
        </button>
      </div>

      {currentWorkspace.pages && currentWorkspace.pages.length > 0 ? (
        <div className="space-y-1">
          {renderPages(currentWorkspace.pages)}
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">📄</div>
          <h2 className="text-2xl font-semibold mb-2">No pages yet</h2>
          <p className="text-muted-foreground mb-6">
            Create your first page to get started
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            Create Page
          </button>
        </div>
      )}

      {/* Create Page Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-background border border-border rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4">Create Page</h2>
            <form onSubmit={handleCreatePage} className="space-y-4">
              {error && (
                <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Page Title
                </label>
                <input
                  type="text"
                  value={pageTitle}
                  onChange={(e) => setPageTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2 rounded-md border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Untitled"
                  autoFocus
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setPageTitle('');
                    setError('');
                  }}
                  className="px-4 py-2 border border-border rounded-md hover:bg-accent transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkspaceView;
