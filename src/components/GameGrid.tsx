import type { Game } from '../types';
import GameCard from './GameCard';

interface Props {
  games: Game[];
  onPlay: (game: Game) => void;
  onFavorite: (game: Game) => void;
  onClick: (game: Game) => void;
  emptyMessage?: string;
}

export default function GameGrid({ games, onPlay, onFavorite, onClick, emptyMessage }: Props) {
  if (games.length === 0) {
    return (
      <div className="placeholder-box">
        {emptyMessage || 'Nenhum jogo encontrado'}
      </div>
    );
  }

  return (
    <div className="game-grid">
      {games.map((game) => (
        <GameCard
          key={game.id}
          game={game}
          onPlay={onPlay}
          onFavorite={onFavorite}
          onClick={onClick}
        />
      ))}
    </div>
  );
}
