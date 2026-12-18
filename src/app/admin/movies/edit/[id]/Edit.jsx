'use client';

import React from 'react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getMovieById, updateMovie } from '../../actions';
import Swal from 'sweetalert2';
import { useAdminRedirect } from '../../../AdminAuth';

const ageRatings = ['APTA', '7', '12', '16', '18', 'Por determinar'];
const genres = [
  'Acción',
  'Ciencia Ficción',
  'Terror',
  'Comedia',
  'Drama',
  'Romance',
  'Animación',
  'Documental',
  'Aventura',
  'Fantasía',
];
const statusOptions = [
  { value: 1, label: 'Activo' },
  { value: 0, label: 'Inactivo' },
];

const EditMovie = ({ params }) => {
  const redirect = useAdminRedirect();
  if (redirect === null) return null;
  return <MovieForm params={params} />;
};

const MovieForm = ({ params }) => {
  const { id } = React.use(params);
  const [formData, setFormData] = useState(null);
  const [posterFile, setPosterFile] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const loadMovie = async () => {
      const movie = await getMovieById(id);
      if (!movie) {
        Swal.fire('Error', 'Película no encontrada.', 'error');
        router.push('/admin/movies');
        return;
      }

      setFormData({
        title: movie.title || '',
        description: movie.description || '',
        duration: movie.duration || '',
        release_date: movie.release_date ? new Date(movie.release_date).toISOString().split('T')[0] : '',
        country: movie.country || '',
        age_rating: movie.age_rating || 'APTA',
        genre: movie.genre || 'Acción',
        trailer_url: movie.trailer_url || '',
        price: movie.price || '',
        poster: movie.poster || '',
        status: movie.status ?? 1,
      });
    };

    loadMovie();
  }, [id, router]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'posterFile') {
      setPosterFile(files[0]);
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trailerId = formData.trailer_url.split('v=')[1]?.split('&')[0];
    const trailerEmbed = trailerId ? `https://www.youtube.com/embed/${trailerId}` : formData.trailer_url;

    const updatedData = {
      ...formData,
      trailer_url: trailerEmbed,
      status: Number(formData.status),
    };

    const result = await updateMovie(id, updatedData, posterFile);

    if (result.success) {
      Swal.fire('Éxito', 'Película actualizada correctamente.', 'success');
      router.push('/admin/movies');
    } else {
      Swal.fire('Error', result.error || 'No se pudo actualizar la película.', 'error');
    }
  };

  if (!formData)
    return (
      <p role="status" className="loader">
        Cargando...
      </p>
    );

  return (
    <div className="wrap page editor ">
      <div>
        <span className="kicker">Administración</span>
        <h1>Editar película</h1>

        <form onSubmit={handleSubmit}>
          <label>
            Título
            <input name="title" value={formData.title} onChange={handleChange} required />
          </label>

          <label>
            Descripción
            <textarea name="description" value={formData.description} onChange={handleChange} required />
          </label>

          <label>
            Duración (min)
            <input
              name="duration"
              type="number"
              value={formData.duration}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Fecha de estreno
            <input
              name="release_date"
              type="date"
              value={formData.release_date}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            País
            <input name="country" value={formData.country} onChange={handleChange} required />
          </label>

          <label>
            Clasificación por edad
            <select name="age_rating" value={formData.age_rating} onChange={handleChange}>
              {ageRatings.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label>
            Género
            <select name="genre" value={formData.genre} onChange={handleChange}>
              {genres.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label>
            Precio (€)
            <input
              name="price"
              type="number"
              step="0.01"
              value={formData.price}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            URL del tráiler (YouTube)
            <input
              name="trailer_url"
              value={formData.trailer_url}
              onChange={handleChange}
              required
              placeholder="https://www.youtube.com/watch?v=ID"
            />
          </label>

          <label>
            Estado
            <select name="status" value={formData.status} onChange={handleChange}>
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Cambiar póster
            <input name="posterFile" type="file" accept="image/*" onChange={handleChange} />
          </label>

          <button type="submit" className="btn">
            Actualizar
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditMovie;
