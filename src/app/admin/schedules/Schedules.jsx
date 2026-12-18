'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useAdminRedirect } from '../AdminAuth';

const Schedules = ({ schedules }) => {
  const redirect = useAdminRedirect();
  if (redirect === null) return null; // Espera o redirige si no está autorizado

  return (
    <div className="wrap page admin-list">
      <span className="kicker">Administración</span>
      <div className="bar">
        <h1>Horarios disponibles</h1>
        <Link className="btn compact" href="/admin/schedules/create">
          Crear nuevo horario
        </Link>
      </div>
      <div className="records">
        <table>
          <thead>
            <tr>
              <th>Póster</th>
              <th>Película</th>
              <th>Duración</th>
              <th>Fecha Estreno</th>
              <th>Horario</th>
              <th>Sala</th>
              <th>Capacidad</th>
            </tr>
          </thead>
          <tbody>
            {schedules.length === 0 ? (
              <tr>
                <td colSpan="7">No hay funciones disponibles.</td>
              </tr>
            ) : (
              schedules.map((s) => (
                <tr key={`${s.movie_id}-${s.room_id}-${s.date_hour}`}>
                  <td data-label="Póster">
                    <Image width={56} height={84} src={`/images/${s.poster}`} alt={s.movie_title} />
                  </td>
                  <td data-label="Película">{s.movie_title}</td>
                  <td data-label="Duración">{s.duration} min</td>
                  <td data-label="Fecha Estreno">{new Date(s.release_date).toLocaleDateString()}</td>
                  <td data-label="Horario">
                    {new Date(s.date_hour).toLocaleString(undefined, {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    })}
                  </td>
                  <td data-label="Sala">{s.room_number}</td>
                  <td data-label="Capacidad">{s.capacity}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Schedules;
