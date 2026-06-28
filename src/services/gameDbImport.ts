import { getGames, insertGame } from './database';
import type { Game, System } from '../types';

function hashId(title: string, system: string): string {
  let h = 0;
  const s = `${system}:${title}`;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h) + s.charCodeAt(i);
    h |= 0;
  }
  const hex = Math.abs(h).toString(16).padStart(8, '0');
  return `${hex}-0000-4000-8000-${hex.padStart(12, '0').slice(0, 12)}`;
}

export async function importGameDB(): Promise<void> {
  const existing = await getGames();
  if (existing.length > 0) return;

  const now = Date.now();
  const systems: { file: string; system: System }[] = [
    { file: '/games-db-ps2.json', system: 'ps2' },
    { file: '/games-db-xbox360.json', system: 'xbox360' },
  ];

  for (const { file, system } of systems) {
    try {
      const res = await fetch(file);
      const titles: string[] = await res.json();
      for (const title of titles) {
        const game: Game = {
          id: hashId(title, system),
          title,
          system,
          filePath: '',
          addedAt: now,
          playCount: 0,
          isFavorite: false,
        };
        await insertGame(game);
      }
    } catch (err) {
      console.error(`Erro ao importar ${file}:`, err);
    }
  }
}
