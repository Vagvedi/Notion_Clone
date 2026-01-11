import { create } from 'zustand';
import api from '../utils/api';

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  createdAt: string;
  updatedAt: string;
  members?: any[];
  pages?: Page[];
}

export interface Page {
  id: string;
  title: string;
  icon?: string;
  cover?: string;
  parentId?: string;
  workspaceId: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  children?: Page[];
  _count?: {
    children: number;
  };
}

interface WorkspaceState {
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  currentPage: Page | null;
  isLoading: boolean;
  error: string | null;
  fetchWorkspaces: () => Promise<void>;
  fetchWorkspace: (id: string) => Promise<void>;
  createWorkspace: (name: string, description?: string, icon?: string) => Promise<Workspace>;
  updateWorkspace: (id: string, data: Partial<Workspace>) => Promise<void>;
  deleteWorkspace: (id: string) => Promise<void>;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  setCurrentPage: (page: Page | null) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaces: [],
  currentWorkspace: null,
  currentPage: null,
  isLoading: false,
  error: null,

  fetchWorkspaces: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/workspaces');
      set({
        workspaces: response.data.data.workspaces,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to fetch workspaces',
        isLoading: false,
      });
    }
  },

  fetchWorkspace: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/workspaces/${id}`);
      const workspace = response.data.data.workspace;
      set({
        currentWorkspace: workspace,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to fetch workspace',
        isLoading: false,
      });
    }
  },

  createWorkspace: async (name: string, description?: string, icon?: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/workspaces', { name, description, icon });
      const workspace = response.data.data.workspace;
      set((state) => ({
        workspaces: [workspace, ...state.workspaces],
        currentWorkspace: workspace,
        isLoading: false,
      }));
      return workspace;
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to create workspace',
        isLoading: false,
      });
      throw error;
    }
  },

  updateWorkspace: async (id: string, data: Partial<Workspace>) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/workspaces/${id}`, data);
      const workspace = response.data.data.workspace;
      set((state) => ({
        workspaces: state.workspaces.map((w) => (w.id === id ? workspace : w)),
        currentWorkspace:
          state.currentWorkspace?.id === id ? workspace : state.currentWorkspace,
        isLoading: false,
      }));
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to update workspace',
        isLoading: false,
      });
      throw error;
    }
  },

  deleteWorkspace: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/workspaces/${id}`);
      set((state) => ({
        workspaces: state.workspaces.filter((w) => w.id !== id),
        currentWorkspace:
          state.currentWorkspace?.id === id ? null : state.currentWorkspace,
        isLoading: false,
      }));
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to delete workspace',
        isLoading: false,
      });
      throw error;
    }
  },

  setCurrentWorkspace: (workspace: Workspace | null) => {
    set({ currentWorkspace: workspace });
  },

  setCurrentPage: (page: Page | null) => {
    set({ currentPage: page });
  },
}));
