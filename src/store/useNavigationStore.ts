import { create } from 'zustand';

export type Page = 'dashboard' | 'ps2' | 'xbox360' | 'downloads' | 'settings';

interface NavigationState {
  currentPage: Page;
  navigate: (page: Page) => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  currentPage: 'dashboard',
  navigate: (page) => set({ currentPage: page }),
}));
