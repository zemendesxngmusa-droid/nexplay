import { useEffect, useState } from 'react';
import { Monitor, Gamepad2, Clock } from 'lucide-react';
import { getGameStats, getRecentGames, getSettings } from '../services/database';
import { useEmulatorStore } from '../store/useEmulatorStore';
import { useGamesStore } from '../store/useGamesStore';
import { launchGame } from '../services/emulator';
import GameCard from '../components/GameCard';
import GameDetail from '../components/GameDetail';
import { showToast } from '../components/Toast';
import type { Game } from '../types';

interface Stats {
  ps2Count: number;
  xboxCount: number;
  recent: Game | null;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({ ps2Count: 0, xboxCount: 0, recent: null });
  const [recentGames, setRecentGames] = useState<Game[]>([]);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const { pcsx2, xenia } = useEmulatorStore();
  const { load } = useGamesStore();

  const refresh = async () => {
    await load();
    const gs = await getGameStats();
    const recents = await getRecentGames(6);

    setStats({
      ps2Count: gs.ps2Count,
      xboxCount: gs.xboxCount,
      recent: recents[0] ?? null,
    });
    setRecentGames(recents);
  };

  useEffect(() => {
    refresh();
  }, []);

  const handlePlay = async (game: Game) => {
    const settings = await getSettings();
    const emulatorPath = game.system === 'ps2' ? settings.pcsx2Path : settings.xeniaPath;
    if (!emulatorPath) {
      showToast({ message: `Configure o ${game.system === 'ps2' ? 'PCSX2' : 'Xenia'} em Settings primeiro`, type: 'error' });
      return;
    }
    await launchGame(game, emulatorPath);
  };

  const { toggleFavorite } = useGamesStore();

  return (
    <div>
      <h1 className="text-2xl" style={{ marginBottom: 32 }}>
        Dashboard
      </h1>

      <div className="stats-row">
        <div className="stat-card">
          <Monitor size={24} color="var(--ps2-color)" />
          <div>
            <div className="text-2xl" style={{ fontWeight: 700, color: 'var(--text-1)' }}>
              {stats.ps2Count}
            </div>
            <div className="text-sm" style={{ color: 'var(--text-2)' }}>
              Jogos PS2
            </div>
          </div>
        </div>

        <div className="stat-card">
          <Gamepad2 size={24} color="var(--xbox-color)" />
          <div>
            <div className="text-2xl" style={{ fontWeight: 700, color: 'var(--text-1)' }}>
              {stats.xboxCount}
            </div>
            <div className="text-sm" style={{ color: 'var(--text-2)' }}>
              Jogos Xbox 360
            </div>
          </div>
        </div>

        <div className="stat-card">
          <Clock size={24} color="var(--accent)" />
          <div>
            <div className="text-sm" style={{ color: 'var(--text-2)' }}>
              Último jogado
            </div>
            <div className="text-sm" style={{ color: 'var(--text-3)' }}>
              {stats.recent ? stats.recent.title : 'Nenhum'}
            </div>
          </div>
        </div>
      </div>

      <section style={{ marginBottom: 40 }}>
        <h2 className="text-xl" style={{ marginBottom: 16, color: 'var(--text-1)' }}>
          Recentes
        </h2>
        {recentGames.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
            {recentGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                onPlay={handlePlay}
                onFavorite={(g) => toggleFavorite(g.id)}
                onClick={setSelectedGame}
              />
            ))}
          </div>
        ) : (
          <div className="placeholder-box">
            Nenhum jogo jogado ainda
          </div>
        )}
      </section>

      {stats.ps2Count + stats.xboxCount > 0 && (
        <section style={{ marginBottom: 40 }}>
          <h2 className="text-xl" style={{ marginBottom: 16, color: 'var(--text-1)' }}>
            Favoritos
          </h2>
          {stats.ps2Count + stats.xboxCount > 0 ? (
            (() => {
              const { games } = useGamesStore.getState();
              const favs = games.filter((g) => g.isFavorite);
              return favs.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
                  {favs.slice(0, 6).map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      onPlay={handlePlay}
                      onFavorite={(g) => toggleFavorite(g.id)}
                      onClick={setSelectedGame}
                    />
                  ))}
                </div>
              ) : (
                <div className="placeholder-box" style={{ padding: 20 }}>
                  Nenhum jogo favoritado. Clique na estrela em um jogo para favoritar.
                </div>
              );
            })()
          ) : null}
        </section>
      )}

      <section>
        <h2 className="text-xl" style={{ marginBottom: 16, color: 'var(--text-1)' }}>
          Emuladores
        </h2>
        <div style={{ display: 'flex', gap: 16 }}>
          <div className="emulator-card">
            <h3 style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 18 }}>
              PCSX2
            </h3>
            <div className="text-sm" style={{ color: pcsx2.status === 'installed' ? 'var(--xbox-color)' : 'var(--text-2)' }}>
              {pcsx2.status === 'installed' ? '✓ Instalado' : 'Não instalado'}
            </div>
          </div>

          <div className="emulator-card">
            <h3 style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 18 }}>
              Xenia Canary
            </h3>
            <div className="text-sm" style={{ color: xenia.status === 'installed' ? 'var(--xbox-color)' : 'var(--text-2)' }}>
              {xenia.status === 'installed' ? '✓ Instalado' : 'Não instalado'}
            </div>
          </div>
        </div>
      </section>

      <GameDetail
        game={selectedGame}
        onClose={() => setSelectedGame(null)}
        onPlay={handlePlay}
        onToggleFavorite={(g) => toggleFavorite(g.id)}
      />
    </div>
  );
}
