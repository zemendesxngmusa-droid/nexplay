import { useState } from 'react';
import { X } from 'lucide-react';
import { insertLink } from '../services/database';
import type { GameLink, System } from '../types';

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

interface Props {
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
}

export default function AddLinkModal({ open, onClose, onAdded }: Props) {
  const [gameTitle, setGameTitle] = useState('');
  const [system, setSystem] = useState<System>('ps2');
  const [type, setType] = useState<GameLink['type']>('download');
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameTitle || !label || !url) return;

    setSaving(true);
    const link: GameLink = {
      id: generateId(),
      gameTitle,
      system,
      type,
      label,
      url,
      addedAt: Date.now(),
    };
    await insertLink(link);
    setSaving(false);
    setGameTitle('');
    setLabel('');
    setUrl('');
    onAdded();
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 className="text-xl" style={{ color: 'var(--text-1)' }}>Adicionar Link</h2>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-2)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Jogo</label>
            <input className="form-input" value={gameTitle} onChange={(e) => setGameTitle(e.target.value)} placeholder="Nome do jogo" required />
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Sistema</label>
              <select
                className="form-input"
                value={system}
                onChange={(e) => setSystem(e.target.value as System)}
                style={{ cursor: 'pointer' }}
              >
                <option value="ps2">PS2</option>
                <option value="xbox360">Xbox 360</option>
              </select>
            </div>

            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Tipo</label>
              <select
                className="form-input"
                value={type}
                onChange={(e) => setType(e.target.value as GameLink['type'])}
                style={{ cursor: 'pointer' }}
              >
                <option value="download">Download ISO</option>
                <option value="mod">Mod</option>
                <option value="dlc">DLC</option>
                <option value="patch">Patch</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Label</label>
            <input className="form-input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex: ISO via MEGA" required />
          </div>

          <div className="form-group">
            <label className="form-label">URL</label>
            <input className="form-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." type="url" required />
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button className="btn-primary" type="submit" disabled={saving} style={{ flex: 1 }}>
              {saving ? 'Salvando...' : 'Adicionar'}
            </button>
            <button className="btn-secondary" type="button" onClick={onClose}>
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
