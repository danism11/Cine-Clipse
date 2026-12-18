'use client';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Icon from '@/components/Icon';
import { useContext } from 'react';
import { Artwork } from '@/components/Artwork';

export const scenes = {
  'Thunderbolts_.avif': '/images/tt.webp',
  '1749067066049_OIP (2).jpg': '/images/origen-scene.webp',
  'Until_Dawn.avif': '/images/dawn-scene.webp',
};

export function ReserveButton({ movieId, movie }) {
  const { setCover } = useContext(Artwork);
  const { data: session } = useSession();
  const router = useRouter();
  const handleClick = () => {
    if (!session?.user) {
      router.push('/login');
    } else {
      setCover({ movieId: Number(movieId), poster: movie.poster, title: movie.title });
      router.push(`/movies/${movieId}/reserve`);
    }
  };

  return (
    <button className="btn" onClick={handleClick}>
      <Icon name="ticket" />
      Reservar
    </button>
  );
}

export function Score({ value }) {
  return (
    <span
      className="score"
      aria-label={value == null ? 'Sin valoración' : 'Valoración ' + value + ' de 5'}
    >
      <Icon name="star" size={16} />
      {value ?? 'N/A'}
    </span>
  );
}

export function MovieFacts({ movie }) {
  return (
    <div className="facts">
      <Score value={movie.average_rating} />
      <span>{movie.year}</span>
      <span>{movie.genre}</span>
      <span>
        <Icon name="clock" size={15} />
        {movie.duration} min
      </span>
      <span className="age" aria-label={'Clasificación ' + movie.age_rating}>
        {movie.age_rating}
      </span>
    </div>
  );
}
