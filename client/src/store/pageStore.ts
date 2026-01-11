import { create } from 'zustand';
import api from '../utils/api';

export interface Block {
  id: string;
  type: string;
  content: any;
  order: number;
  pageId: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
  children?: Block[];
}

export interface PageWithBlocks {
  id: string;
  title: string;
  icon?: string;
  cover?: string;
  parentId?: string;
  workspaceId: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  workspace?: any;
  parent?: any;
  children?: any[];
  blocks: Block[];
}

interface PageState {
  page: PageWithBlocks | null;
  isLoading: boolean;
  error: string | null;
  fetchPage: (id: string) => Promise<void>;
  createPage: (
    title: string,
    workspaceId: string,
    parentId?: string,
    icon?: string
  ) => Promise<PageWithBlocks>;
  updatePage: (id: string, data: Partial<PageWithBlocks>) => Promise<void>;
  deletePage: (id: string) => Promise<void>;
  createBlock: (
    pageId: string,
    type: string,
    content: any,
    order?: number,
    parentId?: string
  ) => Promise<Block>;
  updateBlock: (id: string, data: Partial<Block>) => Promise<void>;
  deleteBlock: (id: string) => Promise<void>;
  updateBlockOrder: (updates: Array<{ id: string; order: number }>) => Promise<void>;
}

export const usePageStore = create<PageState>((set, get) => ({
  page: null,
  isLoading: false,
  error: null,

  fetchPage: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/pages/${id}`);
      set({
        page: response.data.data.page,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to fetch page',
        isLoading: false,
      });
    }
  },

  createPage: async (
    title: string,
    workspaceId: string,
    parentId?: string,
    icon?: string
  ) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/pages', {
        title,
        workspaceId,
        parentId,
        icon,
      });
      const page = response.data.data.page;
      set({ isLoading: false });
      return page;
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to create page',
        isLoading: false,
      });
      throw error;
    }
  },

  updatePage: async (id: string, data: Partial<PageWithBlocks>) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/pages/${id}`, data);
      const page = response.data.data.page;
      set((state) => ({
        page: state.page?.id === id ? page : state.page,
        isLoading: false,
      }));
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to update page',
        isLoading: false,
      });
      throw error;
    }
  },

  deletePage: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/pages/${id}`);
      set({
        page: null,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to delete page',
        isLoading: false,
      });
      throw error;
    }
  },

  createBlock: async (
    pageId: string,
    type: string,
    content: any,
    order?: number,
    parentId?: string
  ) => {
    try {
      const response = await api.post('/blocks', {
        pageId,
        type,
        content,
        order,
        parentId,
      });
      const block = response.data.data.block;
      set((state) => {
        if (!state.page || state.page.id !== pageId) return state;
        return {
          page: {
            ...state.page,
            blocks: [...state.page.blocks, block].sort((a, b) => a.order - b.order),
          },
        };
      });
      return block;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to create block');
    }
  },

  updateBlock: async (id: string, data: Partial<Block>) => {
    try {
      const response = await api.put(`/blocks/${id}`, data);
      const block = response.data.data.block;
      set((state) => {
        if (!state.page) return state;
        return {
          page: {
            ...state.page,
            blocks: state.page.blocks.map((b) => (b.id === id ? block : b)),
          },
        };
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to update block');
    }
  },

  deleteBlock: async (id: string) => {
    try {
      await api.delete(`/blocks/${id}`);
      set((state) => {
        if (!state.page) return state;
        return {
          page: {
            ...state.page,
            blocks: state.page.blocks.filter((b) => b.id !== id),
          },
        };
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to delete block');
    }
  },

  updateBlockOrder: async (updates: Array<{ id: string; order: number }>) => {
    try {
      const response = await api.post('/blocks/batch', { updates });
      const blocks = response.data.data.blocks;
      set((state) => {
        if (!state.page) return state;
        const blockMap = new Map(blocks.map((b: Block) => [b.id, b]));
        return {
          page: {
            ...state.page,
            blocks: state.page.blocks.map((b) => blockMap.get(b.id) || b),
          },
        };
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to update block order');
    }
  },
}));
