import { Command } from '@tauri-apps/plugin-shell';
import { fetch as tauriFetch } from '@tauri-apps/plugin-http';
import { writeFile, mkdir, readDir } from '@tauri-apps/plugin-fs';
import type { Game } from '../types';

export async function launchGame(game: Game, emulatorPath: string): Promise<void> {
  const args = game.system === 'ps2'
    ? ['--fullscreen', '--nogui', `"${game.filePath}"`]
    : [`"${game.filePath}"`];

  await Command.create(emulatorPath, args).execute();
}

interface GithubRelease {
  assets: { name: string; browser_download_url: string }[];
}

export async function getLatestPcsx2Release(): Promise<{ url: string; name: string } | null> {
  try {
    const res = await tauriFetch('https://api.github.com/repos/PCSX2/pcsx2/releases/latest');
    const data: GithubRelease = await res.json();
    const exe = data.assets.find(a => a.name.includes('windows') && a.name.endsWith('.exe'));
    if (exe) return { url: exe.browser_download_url, name: exe.name };
    const sevenZ = data.assets.find(a => a.name.includes('windows') && a.name.endsWith('.7z'));
    if (sevenZ) return { url: sevenZ.browser_download_url, name: sevenZ.name };
    return null;
  } catch {
    return null;
  }
}

export async function getLatestXeniaRelease(): Promise<{ url: string; name: string } | null> {
  try {
    const res = await tauriFetch('https://api.github.com/repos/xenia-canary/xenia-canary/releases/latest');
    const data: GithubRelease = await res.json();
    const asset = data.assets.find(a => a.name === 'xenia_canary.zip');
    if (!asset) return null;
    return { url: asset.browser_download_url, name: asset.name };
  } catch {
    return null;
  }
}

export async function downloadEmulator(url: string, destPath: string, onProgress?: (pct: number) => void): Promise<void> {
  const response = await tauriFetch(url);
  const buffer = await response.arrayBuffer();

  const parentDir = destPath.substring(0, destPath.lastIndexOf('\\'));
  await mkdir(parentDir, { recursive: true });

  await writeFile(destPath, new Uint8Array(buffer));

  if (onProgress) onProgress(100);
}

export async function extractArchive(archivePath: string, destDir: string): Promise<void> {
  await mkdir(destDir, { recursive: true });

  if (archivePath.endsWith('.zip')) {
    await Command.create('powershell', [
      '-NoProfile',
      '-Command',
      `Expand-Archive -Path '${archivePath}' -DestinationPath '${destDir}' -Force`,
    ]).execute();
  } else if (archivePath.endsWith('.7z')) {
    try {
      await Command.create('cmd', ['/c', `"7z" x "${archivePath}" -o"${destDir}" -y`]).execute();
    } catch {
      console.warn('7z não encontrado no PATH. Extraia manualmente.');
    }
  }
}

export async function runInstaller(exePath: string): Promise<void> {
  try {
    await Command.create('cmd', ['/c', `start /wait "" "${exePath}" /S`]).execute();
  } catch {
    await Command.create(exePath, ['/S']).execute();
  }
}

export async function findExtractedExe(dir: string, namePattern: string): Promise<string | null> {
  try {
    const entries = await readDir(dir);
    const match = entries.find((e) => !e.isDirectory && e.name.toLowerCase().includes(namePattern.toLowerCase()));
    if (match) return `${dir}\\${match.name}`;

    for (const entry of entries) {
      if (entry.isDirectory) {
        const result = await findExtractedExe(`${dir}\\${entry.name}`, namePattern);
        if (result) return result;
      }
    }
  } catch {
    return null;
  }
  return null;
}
