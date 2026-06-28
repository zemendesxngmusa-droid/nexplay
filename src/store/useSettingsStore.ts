import { create } from 'zustand';
import { open } from '@tauri-apps/plugin-dialog';
import { getSettings, saveSettings as persistSettings } from '../services/database';
import type { AppSettings } from '../types';

interface SettingsState {
  settings: AppSettings;
  loaded: boolean;
  loading: boolean;
  load: () => Promise<void>;
  update: (partial: Partial<AppSettings>) => void;
  save: () => Promise<void>;
  pickFolder: (key: keyof AppSettings) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: {
    ps2RomsFolder: '',
    xboxGamesFolder: '',
    pcsx2Path: '',
    xeniaPath: '',
    emulatorsFolder: '',
    rawgApiKey: '',
    theme: 'dark',
    selectedWallpaper: '',
    ambientMusic: false,
  },
  loaded: false,
  loading: false,

  load: async () => {
    set({ loading: true });
    const settings = await getSettings();
    set({ settings, loaded: true, loading: false });
  },

  update: (partial) => {
    set((s) => ({ settings: { ...s.settings, ...partial } }));
  },

  save: async () => {
    await persistSettings(get().settings);
  },

  pickFolder: async (key) => {
    const selected = await open({ directory: true, multiple: false, title: 'Selecionar pasta' });
    if (selected) {
      set((s) => ({ settings: { ...s.settings, [key]: selected } }));
    }
  },
}));
