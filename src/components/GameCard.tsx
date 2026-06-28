import { memo } from 'react';
import { Play } from 'lucide-react';
import { getFallbackGradient } from '../services/coverArt';
import type { Game } from '../types';

interface Props {
  game: Game;
  onPlay: (game: Game) => void;
  onFavorite: (game: Game) => void;
  onClick: (game: Game) => void;
}

function GameCard({ game, onPlay, onClick }: Props) {
  const systemLabel = game.system === 'ps2' ? 'PS2' : 'Xbox 360';
  const systemColor = game.system === 'ps2' ? 'var(--ps2-color)' : 'var(--xbox-color)';

  return (
    <div
      className="game-card"
      data-system={game.system}
      onClick={() => onClick(game)}
      style={{ position: 'relative' }}
    >
      <div
        className="game-card-cover"
        style={{
          background: game.coverLocal
            ? `url(${game.coverLocal}) center/cover no-repeat`
            : game.coverUrl
            ? `url(${game.coverUrl}) center/cover no-repeat`
            : getFallbackGradient(game.title),
        }}
      >
        <span
          className="text-xs mono game-card-system-badge"
          style={{
            background: systemColor,
            color: '#fff',
            padding: '2px 8px',
            borderRadius: 4,
            fontWeight: 600,
          }}
        >
          {systemLabel}
        </span>
      </div>

      <div style={{ padding: '12px' }}>
        <div
          className="text-md"
          style={{
            color: 'var(--text-1)',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {game.title}
        </div>
      </div>

      <div
        className="game-card-hover-actions"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 20px' }}
          onClick={() => onPlay(game)}
        >
          <Play size={16} fill="#fff" />
          Jogar
        </button>
      </div>
    </div>
  );
}

export default memo(GameCard);
