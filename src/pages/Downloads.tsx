import { useEffect, useState } from 'react';
import { Plus, ExternalLink, Trash2, Download, X } from 'lucide-react';
import { open } from '@tauri-apps/plugin-shell';
import { getLinks, deleteLink, insertLink } from '../services/database';
import { downloadToFolder, type DownloadTask } from '../services/downloader';
import { useGamesStore } from '../store/useGamesStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { showToast } from '../components/Toast';
import AddLinkModal from '../components/AddLinkModal';
import type { GameLink, System } from '../types';

const typeColors: Record<string, string> = {
  download: 'var(--accent)',
  mod: 'var(--xbox-color)',
  dlc: 'var(--ps2-color)',
  patch: '#9C27B0',
};

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export default function Downloads() {
  const [links, setLinks] = useState<GameLink[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [dlUrl, setDlUrl] = useState('');
  const [dlSystem, setDlSystem] = useState<System>('ps2');
  const [tasks, setTasks] = useState<DownloadTask[]>([]);

  const { load, scanFolder } = useGamesStore();
  const settings = useSettingsStore((s) => s.settings);

  const loadLinks = async () => {
    const all = await getLinks();
    setLinks(all);
  };

  useEffect(() => {
    loadLinks();
  }, []);

  const handleDelete = async (id: string) => {
    await deleteLink(id);
    setLinks((prev) => prev.filter((l) => l.id !== id));
  };

  const handleDirectDownload = async () => {
    if (!dlUrl) return;

    const folder = dlSystem === 'ps2' ? settings.ps2RomsFolder : settings.xboxGamesFolder;
    if (!folder) {
      showToast({ message: 'Configure a pasta de ROMs em Settings primeiro', type: 'error' });
      return;
    }

    const id = generateId();
    const task: DownloadTask = { id, url: dlUrl, fileName: '', destPath: '', progress: 0, status: 'downloading' };
    setTasks((prev) => [...prev, task]);
    setDlUrl('');

    try {
      const result = await downloadToFolder(dlUrl, folder, dlSystem, (pct) => {
        setTasks((prev) => prev.map((t) => t.id === id ? { ...t, progress: pct } : t));
      });

      setTasks((prev) => prev.map((t) => t.id === id ? { ...t, ...result, progress: 100, status: 'done' } : t));

      const title = result.fileName.replace(/\.(iso|bin|img|mdf|nrg|xex|xbla|zip|7z|rar)$/i, '').replace(/[_]/g, ' ');
      await insertLink({
        id: generateId(),
        gameTitle: title,
        system: dlSystem,
        type: 'download',
        label: `ISO — ${result.fileName}`,
        url: dlUrl,
        addedAt: Date.now(),
      });

      showToast({ message: `${result.fileName} baixado! Escaneando biblioteca...`, type: 'success' });
      await scanFolder(folder, dlSystem, settings.rawgApiKey);
      await load();
      loadLinks();
    } catch (err: any) {
      setTasks((prev) => prev.map((t) => t.id === id ? { ...t, status: 'error', error: err?.toString() } : t));
      showToast({ message: `Erro ao baixar: ${err?.toString?.()?.slice(0, 60) || 'desconhecido'}`, type: 'error' });
    }
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const grouped: Record<string, GameLink[]> = {};
  for (const link of links) {
    if (!grouped[link.gameTitle]) grouped[link.gameTitle] = [];
    grouped[link.gameTitle].push(link);
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <h1 className="text-2xl">Downloads & Links</h1>
        <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          Adicionar Link
        </button>
      </div>

      <section style={{ marginBottom: 40 }}>
        <h2 className="text-lg" style={{ color: 'var(--text-1)', fontWeight: 600, marginBottom: 16 }}>
          <Download size={16} style={{ marginRight: 8, verticalAlign: -2 }} />
          Download Direto
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
          <div className="form-group">
            <label className="form-label">URL do arquivo (ISO, .xex, .zip)</label>
            <input
              className="form-input"
              value={dlUrl}
              onChange={(e) => setDlUrl(e.target.value)}
              placeholder="https://exemplo.com/jogo.iso"
            />
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Sistema</label>
              <select className="form-input" value={dlSystem} onChange={(e) => setDlSystem(e.target.value as System)} style={{ cursor: 'pointer' }}>
                <option value="ps2">PS2 → {settings.ps2RomsFolder || '(configurar)'}</option>
                <option value="xbox360">Xbox 360 → {settings.xboxGamesFolder || '(configurar)'}</option>
              </select>
            </div>
            <button className="btn-primary" onClick={handleDirectDownload} disabled={!dlUrl} style={{ display: 'flex', alignItems: 'center', gap: 6, height: 40 }}>
              <Download size={16} />
              Baixar
            </button>
          </div>
        </div>
      </section>

      {tasks.length > 0 && (
        <section style={{ marginBottom: 40 }}>
          <h2 className="text-lg" style={{ color: 'var(--text-1)', fontWeight: 600, marginBottom: 16 }}>
            Transferências
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tasks.map((task) => (
              <div key={task.id} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ color: 'var(--text-1)', fontWeight: 500, fontSize: 14, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {task.fileName || task.url.split('/').pop() || task.url.slice(0, 50)}
                  </div>
                  {task.status === 'done' || task.status === 'error' ? (
                    <button onClick={() => removeTask(task.id)} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer' }}>
                      <X size={16} />
                    </button>
                  ) : null}
                </div>
                <div style={{ height: 4, background: 'var(--bg-raised)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{
                    width: `${task.progress}%`,
                    height: '100%',
                    background: task.status === 'error' ? '#C62828' : task.status === 'done' ? 'var(--xbox-color)' : 'var(--accent)',
                    transition: 'width 0.3s ease',
                  }} />
                </div>
                <div className="text-xs" style={{ color: task.status === 'error' ? '#C62828' : task.status === 'done' ? 'var(--xbox-color)' : 'var(--text-2)' }}>
                  {task.status === 'downloading' ? `Baixando... ${task.progress}%` : task.status === 'done' ? 'Concluído' : `Erro: ${task.error?.slice(0, 80) || 'falha na requisição'}`}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {Object.keys(grouped).length === 0 && tasks.length === 0 && (
        <div className="placeholder-box" style={{ marginBottom: 24 }}>
          Cole uma URL de ROM acima para baixar direto, ou adicione links de download/mods/DLCs manualmente.
        </div>
      )}

      {Object.keys(grouped).length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {Object.entries(grouped).map(([gameTitle, gameLinks]) => (
            <section key={gameTitle}>
              <h2 className="text-lg" style={{ color: 'var(--text-1)', fontWeight: 600, marginBottom: 12 }}>
                {gameTitle}
                <span className="text-sm" style={{ color: 'var(--text-3)', fontWeight: 400, marginLeft: 8 }}>
                  ({gameLinks.length} link{gameLinks.length !== 1 ? 's' : ''})
                </span>
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {gameLinks.map((link) => (
                  <div key={link.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--bg-surface)', borderRadius: 12, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="text-xs mono" style={{ background: typeColors[link.type], color: '#fff', padding: '2px 8px', borderRadius: 4, fontWeight: 600, textTransform: 'uppercase' }}>
                        {link.type}
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-1)', fontWeight: 500 }}>{link.label}</div>
                        <div className="text-xs" style={{ color: 'var(--text-3)' }}>
                          {link.system === 'ps2' ? 'PS2' : 'Xbox 360'} · {new Date(link.addedAt).toLocaleDateString('pt-BR')}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn-secondary" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 4 }} onClick={() => open(link.url)}>
                        <ExternalLink size={14} />
                        Abrir
                      </button>
                      <button style={{ padding: '6px', background: 'none', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-3)', cursor: 'pointer', display: 'flex', alignItems: 'center' }} onClick={() => handleDelete(link.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <AddLinkModal open={modalOpen} onClose={() => setModalOpen(false)} onAdded={loadLinks} />
    </div>
  );
}
