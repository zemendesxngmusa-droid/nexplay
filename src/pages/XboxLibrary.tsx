import { useEffect, useState, useMemo } from 'react';
import { Gamepad2, Search, X as XIcon } from 'lucide-react';
import { useGamesStore } from '../store/useGamesStore';
import { launchGame } from '../services/emulator';
import GameGrid from '../components/GameGrid';
import GameDetail from '../components/GameDetail';
import { showToast } from '../components/Toast';
import { getSettings } from '../services/database';
import type { Game } from '../types';

export default function XboxLibrary() {
  const [games, setGames] = useState<Game[]>([]);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [search, setSearch] = useState('');
  const { loadBySystem, markPlayed, toggleFavorite, removeGame, renameGame } = useGamesStore();

  const loadGames = async () => {
    const gs = await loadBySystem('xbox360');
    setGames(gs);
  };

  useEffect(() => {
    loadGames();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return games;
    const q = search.toLowerCase();
    return games.filter((g) => g.title.toLowerCase().includes(q));
  }, [games, search]);

  const handlePlay = async (game: Game) => {
    const settings = await getSettings();
    const emulatorPath = settings.xeniaPath || '';
    if (!emulatorPath) {
      showToast({ message: 'Configure o caminho do Xenia Canary em Settings primeiro', type: 'error' });
      return;
    }
    await launchGame(game, emulatorPath);
    await markPlayed(game.id);
  };

  const handleDelete = async (game: Game) => {
    await removeGame(game.id);
    showToast({ message: `"${game.title}" removido da biblioteca`, type: 'success' });
    loadGames();
  };

  const handleRename = async (id: string, title: string) => {
    await renameGame(id, title);
    loadGames();
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Gamepad2 size={28} color="var(--xbox-color)" />
        <h1 className="text-2xl">Biblioteca Xbox 360</h1>
        <span className="text-sm mono" style={{ color: 'var(--text-2)', marginLeft: 4 }}>
          {games.length} jogo{games.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24,
        background: 'var(--bg-surface)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)', padding: '8px 14px',
        maxWidth: 400, transition: 'border-color var(--transition-med)',
      }}>
        <Search size={16} color="var(--text-2)" style={{ flexShrink: 0 }} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar jogos..."
          style={{
            background: 'none', border: 'none', outline: 'none',
            color: 'var(--text-1)', fontFamily: 'Rajdhani, sans-serif',
            fontSize: 15, flex: 1, width: '100%',
          }}
        />
        {search && (
          <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', color: 'var(--text-2)', cursor: 'pointer', padding: 0 }}>
            <XIcon size={14} />
          </button>
        )}
      </div>

      <GameGrid
        games={filtered}
        onPlay={handlePlay}
        onFavorite={(g) => toggleFavorite(g.id)}
        onClick={setSelectedGame}
        emptyMessage={search ? `Nenhum jogo Xbox 360 encontrado para "${search}"` : 'Configure a pasta de jogos Xbox 360 em Settings e escaneie sua biblioteca'}
      />

      <GameDetail
        game={selectedGame}
        onClose={() => setSelectedGame(null)}
        onPlay={handlePlay}
        onToggleFavorite={(g) => toggleFavorite(g.id)}
        onDelete={handleDelete}
        onRename={handleRename}
      />
    </div>
  );
}
