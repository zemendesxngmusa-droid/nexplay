export type System = 'ps2' | 'xbox360';

export type EmulatorStatus = 'not_installed' | 'downloading' | 'installed' | 'error';

export interface Game {
  id: string;
  title: string;
  system: System;
  filePath: string;
  coverUrl?: string;
  coverLocal?: string;
  addedAt: number;
  lastPlayed?: number;
  playCount: number;
  isFavorite: boolean;
}

export interface GameLink {
  id: string;
  gameTitle: string;
  system: System;
  type: 'download' | 'mod' | 'dlc' | 'patch';
  label: string;
  url: string;
  addedAt: number;
}

export interface Emulator {
  system: System;
  name: string;
  executablePath: string;
  status: EmulatorStatus;
  version?: string;
  downloadProgress?: number;
}

export interface AppSettings {
  ps2RomsFolder: string;
  xboxGamesFolder: string;
  pcsx2Path: string;
  xeniaPath: string;
  emulatorsFolder: string;
  rawgApiKey: string;
  theme: 'dark';
  selectedWallpaper: string;
  ambientMusic: boolean;
}
