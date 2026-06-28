import { fetch as tauriFetch } from '@tauri-apps/plugin-http';
import { appDataDir } from '@tauri-apps/api/path';
import { writeFile, mkdir } from '@tauri-apps/plugin-fs';

interface RawgResponse {
  results?: { background_image?: string }[];
}

export async function fetchCover(title: string, apiKey: string): Promise<string | null> {
  if (!apiKey) return null;

  const clean = title.replace(/[_\-]/g, ' ').replace(/\.\w+$/, '').trim();
  const url = `https://api.rawg.io/api/games?key=${apiKey}&search=${encodeURIComponent(clean)}&page_size=1`;

  try {
    const res = await tauriFetch(url);
    const data: RawgResponse = await res.json();
    return data.results?.[0]?.background_image ?? null;
  } catch {
    return null;
  }
}

export async function downloadCover(imageUrl: string, gameId: string): Promise<string | null> {
  try {
    const dataDir = await appDataDir();
    const coversDir = `${dataDir}covers`;
    await mkdir(coversDir, { recursive: true });

    const ext = imageUrl.match(/\.(png|jpg|jpeg|webp)/i)?.[0] || '.jpg';
    const localPath = `${coversDir}\\${gameId}${ext}`;

    const res = await tauriFetch(imageUrl);
    const buffer = await res.arrayBuffer();
    await writeFile(localPath, new Uint8Array(buffer));

    return localPath;
  } catch {
    return null;
  }
}

function hashColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash % 360);
  return `hsl(${hue}, 30%, 15%)`;
}

export function getFallbackGradient(title: string): string {
  return `linear-gradient(135deg, ${hashColor(title)}, #0a0a0a)`;
}
