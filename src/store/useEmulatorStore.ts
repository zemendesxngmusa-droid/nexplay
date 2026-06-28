import { create } from 'zustand';
import { getLatestPcsx2Release, getLatestXeniaRelease, downloadEmulator, extractArchive, runInstaller, findExtractedExe } from '../services/emulator';
import { saveSetting } from '../services/database';
import { showToast } from '../components/Toast';
import type { EmulatorStatus } from '../types';

interface EmulatorState {
  pcsx2: { status: EmulatorStatus; version?: string; progress: number };
  xenia: { status: EmulatorStatus; version?: string; progress: number };
  installPcsx2: (destFolder: string) => Promise<string | null>;
  installXenia: (destFolder: string) => Promise<string | null>;
}

export const useEmulatorStore = create<EmulatorState>((set) => ({
  pcsx2: { status: 'not_installed', progress: 0 },
  xenia: { status: 'not_installed', progress: 0 },

  installPcsx2: async (destFolder) => {
    set((s) => ({ pcsx2: { ...s.pcsx2, status: 'downloading', progress: 0 } }));

    try {
      const release = await getLatestPcsx2Release();
      if (!release) throw new Error('Não foi possível encontrar o release');

      const extractDir = `${destFolder}\\pcsx2`;
      const destPath = `${extractDir}\\${release.name}`;
      await downloadEmulator(release.url, destPath, (pct) => {
        set((s) => ({ pcsx2: { ...s.pcsx2, progress: pct } }));
      });

      set((s) => ({ pcsx2: { ...s.pcsx2, status: 'downloading', progress: 99 } }));

      if (release.name.endsWith('.exe')) {
        await runInstaller(destPath);
      } else {
        await extractArchive(destPath, extractDir);
      }

      const exePath = await findExtractedExe(extractDir, 'pcsx2');
      if (exePath) {
        await saveSetting('pcsx2Path', exePath);
        showToast({ message: `PCSX2 instalado e configurado automaticamente!`, type: 'success' });
      }

      set((s) => ({ pcsx2: { ...s.pcsx2, status: 'installed', version: release.name, progress: 100 } }));
      return exePath;
    } catch {
      set((s) => ({ pcsx2: { ...s.pcsx2, status: 'error', progress: 0 } }));
      return null;
    }
  },

  installXenia: async (destFolder) => {
    set((s) => ({ xenia: { ...s.xenia, status: 'downloading', progress: 0 } }));

    try {
      const release = await getLatestXeniaRelease();
      if (!release) throw new Error('Não foi possível encontrar o release');

      const extractDir = `${destFolder}\\xenia`;
      const destPath = `${extractDir}\\${release.name}`;
      await downloadEmulator(release.url, destPath, (pct) => {
        set((s) => ({ xenia: { ...s.xenia, progress: pct } }));
      });

      set((s) => ({ xenia: { ...s.xenia, status: 'downloading', progress: 99 } }));

      if (release.name.endsWith('.exe')) {
        await runInstaller(destPath);
      } else {
        await extractArchive(destPath, extractDir);
      }

      const exePath = await findExtractedExe(extractDir, 'xenia');
      if (exePath) {
        await saveSetting('xeniaPath', exePath);
        showToast({ message: `Xenia Canary instalado e configurado automaticamente!`, type: 'success' });
      }

      set((s) => ({ xenia: { ...s.xenia, status: 'installed', version: release.name, progress: 100 } }));
      return exePath;
    } catch {
      set((s) => ({ xenia: { ...s.xenia, status: 'error', progress: 0 } }));
      return null;
    }
  },
}));
