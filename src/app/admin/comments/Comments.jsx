'use client';

import { useState } from 'react';
import Swal from 'sweetalert2';
import { updateCommentStatus, deleteComment } from './actions';
import { useAdminRedirect } from '../AdminAuth';

const statusText = (status) => {
  switch (status) {
    case 0:
      return 'Pendiente';
    case 1:
      return 'Aceptado';
    case 2:
      return 'Rechazado';
    default:
      return 'Desconocido';
  }
};

const statusColor = (status) => {
  switch (status) {
    case 0:
      return 'tag';
    case 1:
      return 'tag success';
    case 2:
      return 'tag danger';
    default:
      return 'tag';
  }
};

const spoilerColor = (spoiler) => (spoiler ? 'tag danger' : 'tag success');

const Comments = ({ comments }) => {
  const redirect = useAdminRedirect();
  const [allComments, setAllComments] = useState(comments);

  if (redirect === null) return null;

  const handleAction = async (userId, movieId, action) => {
    if (action === 'delete') {
      const confirmResult = await Swal.fire({
        title: '¿Estás seguro?',
        text: 'Este comentario será eliminado y no se podrá recuperar.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar',
      });

      if (!confirmResult.isConfirmed) {
        return; // Si cancelan, no hacer nada
      }
    }

    let result;
    if (action === 'delete') {
      result = await deleteComment(userId, movieId);
    } else {
      // 1 = aceptado, 2 = rechazado
      const newStatus = action === 'accept' ? 1 : 2;
      result = await updateCommentStatus(userId, movieId, newStatus);
    }

    if (result.success) {
      Swal.fire({
        title: 'Éxito',
        text: 'Comentario actualizado.',
        icon: 'success',
        timer: 1000, // 1 segundo
        showConfirmButton: false,
      });

      let updatedComments;
      if (action === 'delete') {
        updatedComments = allComments.filter((c) => !(c.user_id === userId && c.movie_id === movieId));
      } else {
        const newStatus = action === 'accept' ? 1 : 2;
        updatedComments = allComments.map((c) =>
          c.user_id === userId && c.movie_id === movieId ? { ...c, status: newStatus } : c,
        );
      }

      setAllComments(updatedComments);
    } else {
      Swal.fire('Error', result.error || 'No se pudo actualizar el comentario.', 'error');
    }
  };

  return (
    <div className="wrap page admin-list">
      <span className="kicker">Administración</span>
      <div className="bar">
        <h1>Comentarios</h1>
      </div>
      <div className="records">
        <table>
          <thead>
            <tr>
              <th>Película</th>
              <th>Usuario</th>
              <th>Mensaje</th>
              <th>Valoración</th>
              <th>Spoiler</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {allComments.length === 0 && (
              <tr>
                <td colSpan="8">No hay comentarios pendientes.</td>
              </tr>
            )}
            {allComments.map((comment) => (
              <tr key={`${comment.user_id}-${comment.movie_id}`}>
                <td data-label="Película">{comment.movie_title}</td>
                <td data-label="Usuario">
                  {comment.name} {comment.surnames}
                </td>
                <td data-label="Mensaje">{comment.message}</td>
                <td data-label="Valoración">{comment.rating}/5</td>
                <td data-label="Spoiler">
                  <span className={spoilerColor(comment.spoiler)}>{comment.spoiler ? 'Sí' : 'No'}</span>
                </td>

                <td data-label="Fecha">
                  {new Date(comment.created_at).toLocaleString(undefined, {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  })}
                </td>

                <td data-label="Estado">
                  <span className={statusColor(comment.status)}>{statusText(comment.status)}</span>
                </td>

                <td data-label="Acciones">
                  <button
                    title="Aceptar"
                    className="tool success"
                    onClick={() => handleAction(comment.user_id, comment.movie_id, 'accept')}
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
                        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                      />
                    </svg>
                  </button>
                  <button
                    title="Rechazar"
                    className="tool"
                    onClick={() => handleAction(comment.user_id, comment.movie_id, 'reject')}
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
                        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                      />
                    </svg>
                  </button>
                  <button
                    title="Eliminar"
                    className="tool danger"
                    onClick={() => handleAction(comment.user_id, comment.movie_id, 'delete')}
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
                        d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                      />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Comments;
