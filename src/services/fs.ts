import { invoke } from '@tauri-apps/api/core';

export interface FsEntry {
  name: string;
  is_directory: boolean;
}

export async function readDirectory(path: string): Promise<FsEntry[]> {
  return invoke<FsEntry[]>('read_directory', { path });
}

export async function fileExists(path: string): Promise<boolean> {
  return invoke<boolean>('file_exists', { path });
}
