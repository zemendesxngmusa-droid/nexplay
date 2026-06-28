import { useEffect, useState } from 'react';
import { FolderOpen, Key, Download, RefreshCw, Cpu, Search, Image, Music, Volume2, VolumeX } from 'lucide-react';
import { useSettingsStore } from '../store/useSettingsStore';
import { useEmulatorStore } from '../store/useEmulatorStore';
import { useGamesStore } from '../store/useGamesStore';
import { showToast } from '../components/Toast';
import { readDirectory } from '../services/fs';
import { downloadToFolder } from '../services/downloader';
import { extractArchive } from '../services/emulator';
import { startAmbient, stopAmbient } from '../services/ambient';

const KNOWN_BIOS_FILES = [
  'SCPH-10000.BIN', 'SCPH-10010.BIN', 'SCPH-15000.BIN',
  'SCPH-30000.BIN', 'SCPH-34000.BIN', 'SCPH-35000.BIN',
  'SCPH-37000.BIN', 'SCPH-39001.BIN', 'SCPH-50001.BIN',
  'SCPH-55000.BIN', 'SCPH-70000.BIN', 'SCPH-70001.BIN',
  'SCPH-70003.BIN', 'SCPH-77001.BIN', 'SCPH-90001.BIN',
  'PS2_ROM.BIN', 'PS2_EXTRA.BIN', 'ROM1', 'ROM2', 'EROM',
];

export default function Settings() {
  const { settings, loaded, loading, load, update, save, pickFolder } = useSettingsStore();
  const { pcsx2, xenia, installPcsx2, installXenia } = useEmulatorStore();
  const { scanFolder } = useGamesStore();
  const [scanning, setScanning] = useState(false);

  const [biosStatus, setBiosStatus] = useState<'idle' | 'checking' | 'found' | 'not_found'>('idle');
  const [biosFilesFound, setBiosFilesFound] = useState<string[]>([]);
  const [biosFolder, setBiosFolder] = useState('');
  const [biosUrl, setBiosUrl] = useState('');
  const [biosDownloading, setBiosDownloading] = useState(false);
  const [biosProgress, setBiosProgress] = useState(0);

  useEffect(() => {
    if (!loaded && !loading) load();
  }, []);

  useEffect(() => {
    if (settings.pcsx2Path) {
      const dir = settings.pcsx2Path.substring(0, settings.pcsx2Path.lastIndexOf('\\'));
      setBiosFolder(`${dir}\\bios`);
    }
  }, [settings.pcsx2Path]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await save();
  };

  const handleScan = async () => {
    setScanning(true);
    try {
      if (settings.ps2RomsFolder) {
        await scanFolder(settings.ps2RomsFolder, 'ps2', settings.rawgApiKey);
      }
      if (settings.xboxGamesFolder) {
        await scanFolder(settings.xboxGamesFolder, 'xbox360', settings.rawgApiKey);
      }
      showToast({ message: 'Biblioteca escaneada com sucesso!', type: 'success' });
    } catch {
      showToast({ message: 'Erro ao escanear pastas. Verifique os caminhos.', type: 'error' });
    }
    setScanning(false);
  };

  const handleCheckBios = async () => {
    if (!biosFolder) {
      showToast({ message: 'Defina o caminho do emulador PCSX2 primeiro.', type: 'error' });
      return;
    }

    setBiosStatus('checking');
    setBiosFilesFound([]);

    try {
      const entries = await readDirectory(biosFolder);
      const found = entries
        .filter((e) => !e.is_directory)
        .filter((e) => KNOWN_BIOS_FILES.some((bios) => e.name.toUpperCase() === bios) || e.name.toUpperCase().includes('SCPH-'));
      setBiosFilesFound(found.map((f) => f.name));
      setBiosStatus(found.length > 0 ? 'found' : 'not_found');
    } catch {
      setBiosStatus('not_found');
    }
  };

  const handleDownloadBios = async () => {
    if (!biosUrl || !biosFolder) return;
    setBiosDownloading(true);
    setBiosProgress(0);

    try {
      const result = await downloadToFolder(biosUrl, biosFolder, 'ps2', (pct) => setBiosProgress(pct));

      if (result.filePath.endsWith('.zip') || result.filePath.endsWith('.7z')) {
        await extractArchive(result.filePath, biosFolder);
      }

      showToast({ message: 'BIOS baixado com sucesso!', type: 'success' });
      setBiosUrl('');
      handleCheckBios();
    } catch {
      showToast({ message: 'Erro ao baixar BIOS. Verifique a URL.', type: 'error' });
    }
    setBiosDownloading(false);
    setBiosProgress(0);
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 className="text-2xl" style={{ marginBottom: 32 }}>
        Settings
      </h1>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <section className="settings-section">
          <h2 className="section-title"><FolderOpen size={18} />Pastas</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Pasta ROMs PS2</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="form-input"
                  style={{ flex: 1 }}
                  value={settings.ps2RomsFolder}
                  onChange={(e) => update({ ps2RomsFolder: e.target.value })}
                  placeholder="C:\ROMs\PS2"
                />
                <button className="btn-secondary" type="button" onClick={() => pickFolder('ps2RomsFolder')}>
                  Procurar
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Pasta Jogos Xbox 360</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="form-input"
                  style={{ flex: 1 }}
                  value={settings.xboxGamesFolder}
                  onChange={(e) => update({ xboxGamesFolder: e.target.value })}
                  placeholder="C:\Jogos\Xbox360"
                />
                <button className="btn-secondary" type="button" onClick={() => pickFolder('xboxGamesFolder')}>
                  Procurar
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Pasta dos Emuladores</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="form-input"
                  style={{ flex: 1 }}
                  value={settings.emulatorsFolder}
                  onChange={(e) => update({ emulatorsFolder: e.target.value })}
                  placeholder="C:\NexPlay\Emuladores"
                />
                <button className="btn-secondary" type="button" onClick={() => pickFolder('emulatorsFolder')}>
                  Procurar
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="settings-section">
          <h2 className="section-title"><Key size={18} />API</h2>

          <div className="form-group">
            <label className="form-label">RAWG API Key</label>
            <input
              className="form-input"
              value={settings.rawgApiKey}
              onChange={(e) => update({ rawgApiKey: e.target.value })}
              placeholder="Sua chave da RAWG API"
            />
            <a
              href="https://rawg.io/register"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm"
              style={{ marginTop: 4 }}
            >
              Obter key gratuita →
            </a>
          </div>
        </section>

        <section className="settings-section">
          <h2 className="section-title"><Download size={18} />Emuladores</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="emulator-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 18 }}>PCSX2</h3>
                  <div className="text-sm" style={{ color: 'var(--text-2)' }}>
                    {pcsx2.status === 'installed' ? '✓ Instalado' : pcsx2.status === 'downloading' ? `Baixando... ${pcsx2.progress}%` : pcsx2.status === 'error' ? 'Erro ao instalar' : 'Não instalado'}
                  </div>
                </div>
                <button
                  className="btn-primary"
                  type="button"
                  onClick={() => installPcsx2(settings.emulatorsFolder || 'C:\\NexPlay\\Emuladores')}
                  disabled={pcsx2.status === 'downloading' || !settings.emulatorsFolder}
                >
                  {pcsx2.status === 'downloading' ? `${pcsx2.progress}%` : 'Instalar'}
                </button>
              </div>
              {pcsx2.status === 'downloading' && (
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${pcsx2.progress}%`, background: 'var(--accent)' }} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Path manual (opcional)</label>
                <input
                  className="form-input"
                  value={settings.pcsx2Path}
                  onChange={(e) => update({ pcsx2Path: e.target.value })}
                  placeholder="C:\PCSX2\pcsx2.exe"
                />
              </div>
            </div>

            <div className="emulator-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 18 }}>Xenia Canary</h3>
                  <div className="text-sm" style={{ color: 'var(--text-2)' }}>
                    {xenia.status === 'installed' ? '✓ Instalado' : xenia.status === 'downloading' ? `Baixando... ${xenia.progress}%` : xenia.status === 'error' ? 'Erro ao instalar' : 'Não instalado'}
                  </div>
                </div>
                <button
                  className="btn-primary"
                  type="button"
                  onClick={() => installXenia(settings.emulatorsFolder || 'C:\\NexPlay\\Emuladores')}
                  disabled={xenia.status === 'downloading' || !settings.emulatorsFolder}
                >
                  {xenia.status === 'downloading' ? `${xenia.progress}%` : 'Instalar'}
                </button>
              </div>
              {xenia.status === 'downloading' && (
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${xenia.progress}%`, background: 'var(--accent)' }} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Path manual (opcional)</label>
                <input
                  className="form-input"
                  value={settings.xeniaPath}
                  onChange={(e) => update({ xeniaPath: e.target.value })}
                  placeholder="C:\Xenia\xenia_canary.exe"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="settings-section">
          <h2 className="section-title"><Cpu size={18} />BIOS PS2</h2>

          <div className="emulator-card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Pasta BIOS</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="form-input"
                    style={{ flex: 1 }}
                    value={biosFolder}
                    onChange={(e) => setBiosFolder(e.target.value)}
                    placeholder="C:\PCSX2\bios"
                  />
                  <button
                    className="btn-secondary"
                    type="button"
                    onClick={handleCheckBios}
                    disabled={biosStatus === 'checking'}
                  >
                    <Search size={14} style={{ marginRight: 4 }} />
                    Verificar
                  </button>
                </div>
              </div>

              {biosStatus === 'checking' && (
                <div className="text-sm" style={{ color: 'var(--text-2)' }}>
                  Procurando BIOS...
                </div>
              )}

              {biosStatus === 'found' && (
                <div style={{ color: 'var(--xbox-color)', fontWeight: 500, fontSize: 14 }}>
                  ✓ BIOS encontrado ({biosFilesFound.length} arquivo{biosFilesFound.length !== 1 ? 's' : ''})
                  <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {biosFilesFound.map((f) => (
                      <span key={f} className="text-xs mono" style={{ background: 'rgba(16,124,16,0.15)', padding: '2px 8px', borderRadius: 4 }}>
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {biosStatus === 'not_found' && (
                <div style={{ color: '#C62828', fontWeight: 500, fontSize: 14 }}>
                  ✗ Nenhum BIOS encontrado. Cole uma URL abaixo para baixar.
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Download BIOS via URL</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="form-input"
                    style={{ flex: 1 }}
                    value={biosUrl}
                    onChange={(e) => setBiosUrl(e.target.value)}
                    placeholder="https://example.com/bios_pack.zip"
                    disabled={biosDownloading}
                  />
                  <button
                    className="btn-primary"
                    type="button"
                    onClick={handleDownloadBios}
                    disabled={biosDownloading || !biosUrl || !biosFolder}
                  >
                    {biosDownloading ? `${biosProgress}%` : 'Baixar'}
                  </button>
                </div>
              </div>

              {biosDownloading && (
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${biosProgress}%`, background: 'var(--accent)' }} />
                </div>
              )}

              <div className="text-xs" style={{ color: 'var(--text-3)' }}>
                O BIOS do PS2 é proprietário. Você precisa fornecer seu próprio arquivo BIOS (ex: SCPH-39001.bin).
                Coloque os arquivos na pasta acima ou use um link direto para download.
              </div>
            </div>
          </div>
        </section>

        <section className="settings-section">
          <h2 className="section-title"><Image size={18} />Wallpaper</h2>
          <div className="emulator-card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="text-sm" style={{ color: 'var(--text-2)' }}>
                Selecione um wallpaper de fundo para o NexPlay
              </div>
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                gap: 8, maxHeight: 240, overflowY: 'auto',
              }}>
                <div
                  onClick={() => update({ selectedWallpaper: '' })}
                  style={{
                    padding: '16px 8px', borderRadius: 8, cursor: 'pointer',
                    textAlign: 'center', fontSize: 12,
                    background: !settings.selectedWallpaper ? 'var(--accent-burn)' : 'var(--bg-raised)',
                    border: !settings.selectedWallpaper ? '1px solid var(--accent)' : '1px solid var(--border)',
                    color: !settings.selectedWallpaper ? 'var(--accent)' : 'var(--text-2)',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <div style={{ fontSize: 24, marginBottom: 4 }}>⊘</div>
                  Nenhum
                </div>
                {['bg-3840x2160-s1001.bmp','bg-3840x2160-s1002.bmp','bg-3840x2160-s1003.bmp',
                  'bg-3840x2160-s1004.bmp','bg-3840x2160-s1005.bmp','bg-3840x2160-s1006.bmp',
                  'bg-3840x2160-s1007.bmp','bg-3840x2160-s1008.bmp','bg-3840x2160-s1009.bmp',
                  'bg-3840x2160-s1010.bmp','bg-3840x2160-s1011.bmp','bg-3840x2160-s1012.bmp',
                  'bg-3840x2160-s1013.bmp','bg-3840x2160-s1014.bmp','bg-3840x2160-s1015.bmp',
                  'bg-3840x2160-s1016.bmp','bg-3840x2160-s1017.bmp','bg-3840x2160-s1018.bmp',
                  'bg-3840x2160-s1019.bmp','bg-3840x2160-s1020.bmp','bg-3840x2160-s1021.bmp',
                  'bg-3840x2160-s1022.bmp','bg-3840x2160-s1023.bmp','bg-3840x2160-s1024.bmp',
                  'bg-3840x2160-s1025.bmp','bg-2560x1440-s2001.bmp','bg-2560x1440-s2002.bmp',
                  'bg-1920x1080-s3001.bmp','wp-nexplay.jpg','wp-gaming.jpg','wp-dark.jpg',
                  'wp-neon.jpg','wp-cyber.jpg','wp-orange.jpg','wp-abstract.jpg',
                ].map((name) => (
                  <div
                    key={name}
                    onClick={() => update({ selectedWallpaper: name })}
                    style={{
                      padding: '12px 8px', borderRadius: 8, cursor: 'pointer',
                      textAlign: 'center', fontSize: 11,
                      background: settings.selectedWallpaper === name ? 'var(--accent-burn)' : 'var(--bg-raised)',
                      border: settings.selectedWallpaper === name ? '1px solid var(--accent)' : '1px solid var(--border)',
                      color: settings.selectedWallpaper === name ? 'var(--accent)' : 'var(--text-2)',
                      transition: 'all var(--transition-fast)',
                      wordBreak: 'break-all',
                      lineHeight: 1.3,
                    }}
                  >
                    <div style={{
                      width: '100%', height: 48, borderRadius: 4, marginBottom: 6,
                      background: name.endsWith('.bmp')
                        ? `linear-gradient(135deg, #1a0a00, #2d1500, #1a0a00)`
                        : `url(/wallpapers/${name}) center/cover no-repeat`,
                      border: '1px solid var(--border)',
                    }} />
                    {name.replace(/\.(bmp|jpg)$/, '').replace(/^(bg|wp)-/, '')}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="settings-section">
          <h2 className="section-title"><Music size={18} />Áudio Ambiente</h2>
          <div className="emulator-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ color: 'var(--text-1)', fontWeight: 600 }}>Música ambiente</div>
                <div className="text-sm" style={{ color: 'var(--text-2)' }}>
                  {settings.ambientMusic ? 'Tocando pads ambientes' : 'Desativado'}
                </div>
              </div>
              <button
                className={settings.ambientMusic ? 'btn-primary' : 'btn-secondary'}
                type="button"
                onClick={() => {
                  const newVal = !settings.ambientMusic;
                  update({ ambientMusic: newVal });
                  if (newVal) {
                    startAmbient();
                    showToast({ message: 'Música ambiente ativada', type: 'success' });
                  } else {
                    stopAmbient();
                  }
                }}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {settings.ambientMusic ? <Volume2 size={16} /> : <VolumeX size={16} />}
                {settings.ambientMusic ? 'Desativar' : 'Ativar'}
              </button>
            </div>
          </div>
        </section>

        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Carregando...' : 'Salvar'}
          </button>
          <button className="btn-secondary" type="button" onClick={handleScan} disabled={scanning} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} className={scanning ? 'spin' : ''} />
            {scanning ? 'Escaneando...' : 'Escanear Biblioteca'}
          </button>
        </div>
      </form>
    </div>
  );
}
