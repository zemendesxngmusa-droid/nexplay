import { create } from 'zustand';
import { readDirectory } from '../services/fs';
import { getGames, getGamesBySystem, insertGame, deleteGame, updateGameLastPlayed, updateGameFavorite, updateGameCover, updateGameTitle } from '../services/database';
import { fetchCover, downloadCover } from '../services/coverArt';
import type { Game, System } from '../types';

interface GamesState {
  games: Game[];
  loading: boolean;
  load: () => Promise<void>;
  loadBySystem: (system: System) => Promise<Game[]>;
  scanFolder: (folder: string, system: System, rawgApiKey: string) => Promise<void>;
  removeGame: (id: string) => Promise<void>;
  renameGame: (id: string, title: string) => Promise<void>;
  markPlayed: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  getRecent: (limit?: number) => Game[];
  getStats: () => { ps2Count: number; xboxCount: number; recent: Game | null };
}

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

const PS2_EXTS = ['.iso', '.bin', '.img', '.mdf', '.nrg'];
const XBOX_EXTS = ['.xex', '.xbla', '.iso'];

export const useGamesStore = create<GamesState>((set, get) => ({
  games: [],
  loading: false,

  load: async () => {
    set({ loading: true });
    const games = await getGames();
    set({ games, loading: false });
  },

  loadBySystem: async (system) => {
    return getGamesBySystem(system);
  },

  scanFolder: async (folder, system, rawgApiKey) => {
    if (!folder) return;

    set({ loading: true });
    const exts = system === 'ps2' ? PS2_EXTS : XBOX_EXTS;

    try {
      const entries = await readDirectory(folder);
      const romFiles = entries.filter((e) => {
        if (e.is_directory) return false;
        const name = e.name.toLowerCase();
        return exts.some((ext) => name.endsWith(ext));
      });

      const existing = await getGamesBySystem(system);
      const existingPaths = new Set(existing.map((g) => g.filePath.toLowerCase()));

      for (const file of romFiles) {
        const filePath = `${folder}\\${file.name}`;
        if (existingPaths.has(filePath.toLowerCase())) continue;

        const title = file.name.replace(/\.(iso|bin|img|mdf|nrg|xex|xbla)$/i, '').replace(/[_]/g, ' ');
        const id = generateId();
        const now = Date.now();

        const game: Game = {
          id,
          title,
          system,
          filePath,
          addedAt: now,
          playCount: 0,
          isFavorite: false,
        };

        await insertGame(game);

        if (rawgApiKey) {
          const coverUrl = await fetchCover(title, rawgApiKey);
          if (coverUrl) {
            const localPath = await downloadCover(coverUrl, id);
            await updateGameCover(id, coverUrl, localPath ?? undefined);
          }
        }
      }
    } catch (err) {
      console.error('Erro ao escanear pasta:', err);
    }

    const games = await getGames();
    set({ games, loading: false });
  },

  removeGame: async (id) => {
    await deleteGame(id);
    set((s) => ({ games: s.games.filter((g) => g.id !== id) }));
  },

  renameGame: async (id, title) => {
    await updateGameTitle(id, title);
    set((s) => ({
      games: s.games.map((g) => (g.id === id ? { ...g, title } : g)),
    }));
  },

  markPlayed: async (id) => {
    await updateGameLastPlayed(id);
    set((s) => ({
      games: s.games.map((g) =>
        g.id === id ? { ...g, lastPlayed: Date.now(), playCount: g.playCount + 1 } : g
      ),
    }));
  },

  toggleFavorite: async (id) => {
    const game = get().games.find((g) => g.id === id);
    if (!game) return;
    const newVal = !game.isFavorite;
    await updateGameFavorite(id, newVal);
    set((s) => ({
      games: s.games.map((g) => (g.id === id ? { ...g, isFavorite: newVal } : g)),
    }));
  },

  getRecent: (limit = 6) => {
    return get().games
      .filter((g) => g.lastPlayed)
      .sort((a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0))
      .slice(0, limit);
  },

  getStats: () => {
    const games = get().games;
    const ps2Count = games.filter((g) => g.system === 'ps2').length;
    const xboxCount = games.filter((g) => g.system === 'xbox360').length;
    const sorted = [...games].filter((g) => g.lastPlayed).sort((a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0));
    return { ps2Count, xboxCount, recent: sorted[0] ?? null };
  },
}));
