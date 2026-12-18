'use client';

import React, { useState, useEffect } from 'react';
import { getCommentsByMovieId, addComment, deleteCommentById } from '../actions';
import { useSession } from 'next-auth/react';
import Swal from 'sweetalert2';

const Comments = ({ movieId, revealed, onReveal }) => {
  const [comments, setComments] = useState(null);
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(1);
  const [spoiler, setSpoiler] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const { data: session } = useSession();

  useEffect(() => {
    async function fetchComments() {
      const commentsData = await getCommentsByMovieId(movieId);
      setComments(commentsData);
    }
    fetchComments();
  }, [movieId, submitted]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!session) {
      setError('Debes iniciar sesión para comentar.');
      return;
    }

    const res = await addComment({ movieId, message, rating, spoiler });

    if (!res.success) {
      setError(res.error);
    } else {
      setMessage('');
      setRating(1);
      setSpoiler(false);
      setSubmitted(!submitted);

      setSuccessMessage(res.message || 'Comentario enviado correctamente.');

      setTimeout(() => setSuccessMessage(''), 5000);
    }
  };

  const handleDeleteComment = async (userId) => {
    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: 'Esta acción eliminará tu comentario permanentemente.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (result.isConfirmed) {
      const res = await deleteCommentById(movieId, userId);
      if (res.success) {
        setSubmitted(!submitted);
        Swal.fire('Eliminado', 'Tu comentario ha sido eliminado.', 'success');
      } else {
        Swal.fire('Error', res.error || 'No se pudo eliminar el comentario.', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Formulario de reseña */}
      {session && (
        <form onSubmit={handleSubmit} className="review-form">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Textarea */}
            <textarea
              aria-label="Tu comentario"
              className="flex-1"
              rows={4}
              placeholder="Escribe tu comentario..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />

            {/* Opciones */}
            <div className="flex flex-col justify-between items min-w-[150px]">
              <div className="flex flex-col items-start">
                {/* Calificación con estrellas */}
                <div className="text-white mb-4">
                  <p className="mb-1 font-semibold">Calificación:</p>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`text-2xl ${
                          star <= rating ? 'text-yellow-400' : 'text-gray-500'
                        } hover:text-yellow-500 transition-colors`}
                        aria-pressed={star === rating}
                        aria-label={`Calificación ${star} estrellas`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                {/* Spoiler con icono */}
                <label className="text-white flex items-center gap-2 mb-4 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={spoiler}
                    onChange={(e) => setSpoiler(e.target.checked)}
                    className="w-5 h-5"
                  />
                  <span className="flex items-center gap-1">Contiene spoiler</span>
                </label>
              </div>

              {/* Botón enviar */}
              <button type="submit" className="btn compact">
                Enviar reseña
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="danger">
              {error}
            </p>
          )}

          {successMessage && (
            <p role="status" className="success">
              {successMessage}
            </p>
          )}
        </form>
      )}

      {/* Lista de comentarios */}
      {!comments ? (
        <p role="status" className="loader">
          Cargando comentarios...
        </p>
      ) : comments.length === 0 ? (
        <p className="text-gray-400">No hay comentarios disponibles.</p>
      ) : (
        comments.map((comment, index) => (
          <div key={index} className="review">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="font-bold text-white">{comment.user_name}</span>
                <span className="text-yellow-400 font-semibold flex items-center gap-1">
                  ★ {comment.rating}
                </span>
              </div>

              {/* Botón eliminar solo para autor o admin */}
              {session &&
                (session.user.id === comment.user_id || session.user.role === 'administrador') && (
                  <button
                    onClick={() => handleDeleteComment(comment.user_id)}
                    aria-label="Eliminar comentario"
                    className="danger"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="w-8 h-8 p-1 cursor-pointer hover:bg-red-600 hover:text-white hover:rounded-full transition"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                      />
                    </svg>
                  </button>
                )}
            </div>

            <div className="flex items-center gap-4">
              {comment.spoiler && !revealed.has(index) ? (
                <button className="inline-link" onClick={() => onReveal(index)}>
                  Este comentario contiene spoilers. Mostrar comentario
                </button>
              ) : (
                <p className="review-text">{comment.message}</p>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default Comments;
