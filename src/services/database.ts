import Database from '@tauri-apps/plugin-sql';
import type { Game, GameLink, AppSettings } from '../types';

let db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load('sqlite:nexplay.db');
  }
  return db;
}

export async function getSettings(): Promise<AppSettings> {
  const d = await getDb();
  const rows = await d.select<{ key: string; value: string }[]>('SELECT key, value FROM settings');
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    ps2RomsFolder: map.ps2RomsFolder || '',
    xboxGamesFolder: map.xboxGamesFolder || '',
    pcsx2Path: map.pcsx2Path || '',
    xeniaPath: map.xeniaPath || '',
    emulatorsFolder: map.emulatorsFolder || '',
    rawgApiKey: map.rawgApiKey || '',
    theme: 'dark',
    selectedWallpaper: map.selectedWallpaper || '',
    ambientMusic: map.ambientMusic === 'true',
  };
}

export async function saveSetting(key: string, value: string): Promise<void> {
  const d = await getDb();
  await d.execute('INSERT OR REPLACE INTO settings (key, value) VALUES ($1, $2)', [key, value]);
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  for (const [key, value] of Object.entries(settings)) {
    if (typeof value === 'string') {
      await saveSetting(key, value);
    }
  }
}

export async function getGames(): Promise<Game[]> {
  const d = await getDb();
  const rows = await d.select<any[]>('SELECT * FROM games ORDER BY title ASC');
  return rows.map(normalizeGame);
}

export async function getGamesBySystem(system: string): Promise<Game[]> {
  const d = await getDb();
  const rows = await d.select<any[]>('SELECT * FROM games WHERE system = $1 ORDER BY title ASC', [system]);
  return rows.map(normalizeGame);
}

export async function getRecentGames(limit = 6): Promise<Game[]> {
  const d = await getDb();
  const rows = await d.select<any[]>(
    'SELECT * FROM games WHERE last_played IS NOT NULL ORDER BY last_played DESC LIMIT $1',
    [limit]
  );
  return rows.map(normalizeGame);
}

export async function getGameStats(): Promise<{ ps2Count: number; xboxCount: number; totalPlayed: number }> {
  const d = await getDb();
  const ps2 = await d.select<{ c: number }[]>('SELECT COUNT(*) as c FROM games WHERE system = $1', ['ps2']);
  const xbox = await d.select<{ c: number }[]>('SELECT COUNT(*) as c FROM games WHERE system = $1', ['xbox360']);
  const played = await d.select<{ c: number }[]>('SELECT COUNT(*) as c FROM games WHERE last_played IS NOT NULL');
  return {
    ps2Count: ps2[0]?.c ?? 0,
    xboxCount: xbox[0]?.c ?? 0,
    totalPlayed: played[0]?.c ?? 0,
  };
}

export async function insertGame(game: Game): Promise<void> {
  const d = await getDb();
  await d.execute(
    `INSERT OR REPLACE INTO games (id, title, system, file_path, cover_url, cover_local, added_at, last_played, play_count, is_favorite)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [game.id, game.title, game.system, game.filePath, game.coverUrl ?? null, game.coverLocal ?? null, game.addedAt, game.lastPlayed ?? null, game.playCount, game.isFavorite ? 1 : 0]
  );
}

export async function updateGameCover(gameId: string, coverUrl: string, coverLocal?: string): Promise<void> {
  const d = await getDb();
  await d.execute('UPDATE games SET cover_url = $1, cover_local = $2 WHERE id = $3', [coverUrl, coverLocal ?? null, gameId]);
}

export async function updateGameTitle(gameId: string, title: string): Promise<void> {
  const d = await getDb();
  await d.execute('UPDATE games SET title = $1 WHERE id = $2', [title, gameId]);
}

export async function updateGameLastPlayed(gameId: string): Promise<void> {
  const d = await getDb();
  await d.execute('UPDATE games SET last_played = $1, play_count = play_count + 1 WHERE id = $2', [Date.now(), gameId]);
}

export async function updateGameFavorite(gameId: string, isFavorite: boolean): Promise<void> {
  const d = await getDb();
  await d.execute('UPDATE games SET is_favorite = $1 WHERE id = $2', [isFavorite ? 1 : 0, gameId]);
}

export async function deleteGame(gameId: string): Promise<void> {
  const d = await getDb();
  await d.execute('DELETE FROM games WHERE id = $1', [gameId]);
}

export async function getLinks(): Promise<GameLink[]> {
  const d = await getDb();
  return d.select<any[]>('SELECT * FROM game_links ORDER BY game_title ASC').then(rs => rs.map(normalizeLink));
}

export async function getLinksByGame(title: string): Promise<GameLink[]> {
  const d = await getDb();
  return d.select<any[]>('SELECT * FROM game_links WHERE game_title = $1 ORDER BY added_at DESC', [title]).then(rs => rs.map(normalizeLink));
}

export async function insertLink(link: GameLink): Promise<void> {
  const d = await getDb();
  await d.execute(
    `INSERT INTO game_links (id, game_title, system, type, label, url, added_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [link.id, link.gameTitle, link.system, link.type, link.label, link.url, link.addedAt]
  );
}

export async function deleteLink(linkId: string): Promise<void> {
  const d = await getDb();
  await d.execute('DELETE FROM game_links WHERE id = $1', [linkId]);
}

function normalizeGame(row: any): Game {
  return {
    id: row.id,
    title: row.title,
    system: row.system,
    filePath: row.file_path,
    coverUrl: row.cover_url ?? undefined,
    coverLocal: row.cover_local ?? undefined,
    addedAt: row.added_at,
    lastPlayed: row.last_played ?? undefined,
    playCount: row.play_count,
    isFavorite: row.is_favorite === 1,
  };
}

function normalizeLink(row: any): GameLink {
  return {
    id: row.id,
    gameTitle: row.game_title,
    system: row.system,
    type: row.type,
    label: row.label,
    url: row.url,
    addedAt: row.added_at,
  };
}
