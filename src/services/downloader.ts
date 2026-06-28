import { fetch as tauriFetch } from '@tauri-apps/plugin-http';
import { writeFile, mkdir } from '@tauri-apps/plugin-fs';

export interface DownloadTask {
  id: string;
  url: string;
  fileName: string;
  destPath: string;
  progress: number;
  status: 'downloading' | 'done' | 'error';
  error?: string;
}

export async function downloadToFolder(
  url: string,
  destFolder: string,
  _system: 'ps2' | 'xbox360',
  onProgress?: (pct: number) => void
): Promise<{ filePath: string; fileName: string }> {
  await mkdir(destFolder, { recursive: true });

  const fileName = url.split('/').pop()?.split('?')[0] || `rom_${Date.now()}.iso`;
  const destPath = `${destFolder}\\${fileName}`;

  const response = await tauriFetch(url);
  const buffer = await response.arrayBuffer();
  if (onProgress) onProgress(50);

  await writeFile(destPath, new Uint8Array(buffer));
  if (onProgress) onProgress(100);

  return { filePath: destPath, fileName };
}
