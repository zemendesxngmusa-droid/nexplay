import { useEffect, useState } from 'react';
import { X, Play, Star, StarOff, ExternalLink, Trash2, Edit3, Check, X as XIcon } from 'lucide-react';
import { open } from '@tauri-apps/plugin-shell';
import { getLinksByGame } from '../services/database';
import { getFallbackGradient } from '../services/coverArt';
import type { Game, GameLink } from '../types';

interface Props {
  game: Game | null;
  onClose: () => void;
  onPlay: (game: Game) => void;
  onToggleFavorite: (game: Game) => void;
  onDelete?: (game: Game) => void;
  onRename?: (id: string, title: string) => void;
}

function renderLinkSection(links: GameLink[], type: string, title: string, color: string) {
  const filtered = links.filter((l) => l.type === type);
  if (filtered.length === 0) return null;

  return (
    <div>
      <h3 className="text-lg" style={{ color: 'var(--text-1)', fontWeight: 600, marginBottom: 12 }}>
        {title}
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filtered.map((link) => (
          <div
            key={link.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              background: 'var(--bg-raised)',
              borderRadius: 8,
              border: '1px solid var(--border)',
            }}
          >
            <div>
              <div style={{ color: 'var(--text-1)', fontWeight: 500, fontSize: 14 }}>{link.label}</div>
              <div className="text-xs" style={{ color, fontWeight: 600, textTransform: 'uppercase' }}>
                {link.type}
              </div>
            </div>
            <button
              className="btn-secondary"
              style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 4 }}
              onClick={() => open(link.url)}
            >
              <ExternalLink size={14} />
              Abrir
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GameDetail({ game, onClose, onPlay, onToggleFavorite, onDelete, onRename }: Props) {
  const [links, setLinks] = useState<GameLink[]>([]);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (game) {
      getLinksByGame(game.title).then(setLinks);
      setEditTitle(game.title);
    } else {
      setLinks([]);
      setEditing(false);
      setConfirmDelete(false);
    }
  }, [game]);

  if (!game) return null;

  const systemColor = game.system === 'ps2' ? 'var(--ps2-color)' : 'var(--xbox-color)';
  const systemLabel = game.system === 'ps2' ? 'PS2' : 'Xbox 360';
  const addedDate = new Date(game.addedAt).toLocaleDateString('pt-BR');

  const handleSaveTitle = () => {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== game.title && onRename) {
      onRename(game.id, trimmed);
    }
    setEditing(false);
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(game);
    }
    onClose();
  };

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="drawer">
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16/9',
            background: game.coverLocal
              ? `url(${game.coverLocal}) center/cover no-repeat`
              : game.coverUrl
              ? `url(${game.coverUrl}) center/cover no-repeat`
              : getFallbackGradient(game.title),
            flexShrink: 0,
          }}
        >
          <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 8 }}>
            <button
              onClick={() => { setEditing(true); setEditTitle(game.title); }}
              style={{
                width: 36, height: 36, borderRadius: 8, background: 'rgba(0,0,0,0.5)',
                border: 'none', color: '#fff', cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Edit3 size={16} />
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              style={{
                width: 36, height: 36, borderRadius: 8, background: 'rgba(198,40,40,0.4)',
                border: 'none', color: '#fff', cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Trash2 size={16} />
            </button>
            <button
              onClick={onClose}
              style={{
                width: 36, height: 36, borderRadius: 8, background: 'rgba(0,0,0,0.5)',
                border: 'none', color: '#fff', cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>
          {editing ? (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                className="form-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveTitle(); if (e.key === 'Escape') setEditing(false); }}
                autoFocus
                style={{ flex: 1, fontSize: 18, fontWeight: 700 }}
              />
              <button className="btn-primary" style={{ padding: '8px 12px' }} onClick={handleSaveTitle}>
                <Check size={16} />
              </button>
              <button className="btn-secondary" style={{ padding: '8px 12px' }} onClick={() => setEditing(false)}>
                <XIcon size={16} />
              </button>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span
                  className="text-xs mono"
                  style={{ background: systemColor, color: '#fff', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}
                >
                  {systemLabel}
                </span>
              </div>
              <h2 className="text-xl" style={{ color: 'var(--text-1)', fontWeight: 700 }}>
                {game.title}
              </h2>
            </div>
          )}

          {confirmDelete && (
            <div style={{
              background: 'rgba(198,40,40,0.1)', border: '1px solid rgba(198,40,40,0.3)',
              borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', gap: 12,
            }}>
              <span style={{ color: '#EF5350', fontSize: 14 }}>Deletar "{game.title}"?</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-primary" style={{ background: '#C62828' }} onClick={handleDelete}>
                  Deletar
                </button>
                <button className="btn-secondary" onClick={() => setConfirmDelete(false)}>
                  Cancelar
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'center' }}
              onClick={() => onPlay(game)}
            >
              <Play size={16} fill="#fff" />
              Jogar
            </button>
            <button
              className="btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              onClick={() => onToggleFavorite(game)}
            >
              {game.isFavorite ? <Star size={16} color="var(--accent)" fill="var(--accent)" /> : <StarOff size={16} />}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 24, color: 'var(--text-2)', fontSize: 13 }}>
            <div>
              <div style={{ color: 'var(--text-3)' }}>Adicionado</div>
              <div>{addedDate}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-3)' }}>Vezes jogado</div>
              <div>{game.playCount}</div>
            </div>
            {game.lastPlayed && (
              <div>
                <div style={{ color: 'var(--text-3)' }}>Última vez</div>
                <div>{new Date(game.lastPlayed).toLocaleDateString('pt-BR')}</div>
              </div>
            )}
          </div>

          {renderLinkSection(links, 'download', 'Downloads', 'var(--accent)')}
          {renderLinkSection(links, 'mod', 'Mods', 'var(--xbox-color)')}
          {renderLinkSection(links, 'patch', 'Patches', '#9C27B0')}
          {renderLinkSection(links, 'dlc', 'DLC', 'var(--ps2-color)')}

          {links.length === 0 && (
            <div className="placeholder-box" style={{ padding: 20 }}>
              Nenhum link cadastrado para este jogo
            </div>
          )}
        </div>
      </div>
    </>
  );
}
