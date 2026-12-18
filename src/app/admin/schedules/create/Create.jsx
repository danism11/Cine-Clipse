'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import { createSchedule } from '../actions';
import { useAdminRedirect } from '../../AdminAuth';

const Create = ({ movies = [], rooms = [] }) => {
  const [movieId, setMovieId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [dateHour, setDateHour] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const redirect = useAdminRedirect();

  if (redirect === null) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: 'Una vez creado el horario, no se podrá modificar ni eliminar.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#dc2626',
      confirmButtonText: 'Sí, crear',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return; // Si cancela, no continúa

    setLoading(true);

    const res = await createSchedule(movieId, roomId, dateHour);

    setLoading(false);

    if (res.success) {
      Swal.fire({
        icon: 'success',
        title: 'Horario creado',
        text: 'El horario fue creado correctamente.',
        timer: 1000, // se cierra automáticamente tras 1 segundo
        showConfirmButton: false,
      }).then(() => {
        router.push('/admin/schedules');
      });
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: res.error || 'Error al crear el horario',
        confirmButtonColor: '#dc2626',
      });
    }
  };

  return (
    <div className="wrap page editor schedule-form">
      <div>
        <span className="kicker">Administración</span>
        <h1>Crear horario</h1>

        <form onSubmit={handleSubmit}>
          <label>
            Película
            <select value={movieId} onChange={(e) => setMovieId(e.target.value)} required>
              <option value="" disabled>
                Selecciona una película
              </option>
              {movies.map((movie) => (
                <option key={movie.movie_id} value={movie.movie_id}>
                  {movie.title}
                </option>
              ))}
            </select>
          </label>

          <label>
            Sala
            <select value={roomId} onChange={(e) => setRoomId(e.target.value)} required>
              <option value="" disabled>
                Selecciona una sala
              </option>
              {rooms.map((room) => (
                <option key={room.room_id} value={room.room_id}>
                  Sala {room.number}
                </option>
              ))}
            </select>
          </label>

          <label>
            Fecha y hora
            <input
              type="datetime-local"
              value={dateHour}
              onChange={(e) => setDateHour(e.target.value)}
              required
            />
          </label>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Creando...' : 'Crear Horario'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Create;
