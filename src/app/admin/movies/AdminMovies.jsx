'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useAdminRedirect } from '../AdminAuth';
import { deleteMovie } from './actions';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';

const AdminMovies = ({ movies }) => {
  const redirect = useAdminRedirect();
  const router = useRouter();

  if (redirect === null) return null; // Espera o redirige si no está autorizado

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: 'Esta acción desactivará la película.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, desactivarla',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return;

    const res = await deleteMovie(id);

    if (res.success) {
      await Swal.fire({
        icon: 'success',
        title: 'Desactivada',
        text: 'La película ha sido desactivada correctamente.',
        timer: 1000,
        showConfirmButton: false,
      });
      router.refresh();
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo desactivar la película.',
      });
    }
  };

  return (
    <div className="wrap page admin-list">
      <span className="kicker">Administración</span>
      <div className="bar">
        <h1>Películas</h1>
        <Link className="btn compact" href="/admin/movies/create">
          Crear película
        </Link>
      </div>
      <div className="records">
        <table>
          <thead>
            <tr>
              <th>Póster</th>
              <th>Título</th>
              <th>Año</th>
              <th>Puntuación</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {movies.map((movie) => (
              <tr key={movie.movie_id}>
                <td data-label="Póster">
                  <Image src={`/images/${movie.image}`} alt={movie.title} width={60} height={90} />
                </td>
                <td data-label="Título">{movie.title}</td>
                <td data-label="Año">{movie.year}</td>
                <td data-label="Puntuación">{movie.rating ? movie.rating : 'N/A'}</td>
                <td data-label="Estado">
                  <span className={movie.status === 1 ? 'tag success' : 'tag danger'}>
                    {movie.status === 1 ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td data-label="Acciones">
                  <Link
                    className="tool"
                    aria-label={'Editar ' + movie.title}
                    href={`/admin/movies/edit/${movie.movie_id}`}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="size-6"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                      />
                    </svg>
                  </Link>
                  <button
                    className="tool danger"
                    aria-label={'Desactivar ' + movie.title}
                    onClick={() => handleDelete(movie.movie_id)}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="size-6"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                      />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {movies.length === 0 && <p className="empty">No hay películas registradas.</p>}
      </div>
    </div>
  );
};

export default AdminMovies;
