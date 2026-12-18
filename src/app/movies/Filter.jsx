'use client';

const Filter = ({ showFilters, setShowFilters, filters, setFilters, onApply }) => {
  return (
    <aside id="filters" hidden={!showFilters} aria-label="Filtrar cartelera" className="filters">
      {/* Filtro de Género */}
      <div>
        <label htmlFor="filter-genre">Género</label>
        <select
          id="filter-genre"
          value={filters.genre}
          onChange={(e) => setFilters({ ...filters, genre: e.target.value })}
        >
          <option>Todos</option>
          <option>Acción</option>
          <option>Ciencia Ficción</option>
          <option>Terror</option>
          <option>Comedia</option>
          <option>Drama</option>
          <option>Romance</option>
          <option>Animación</option>
          <option>Documental</option>
          <option>Aventura</option>
          <option>Fantasía</option>
        </select>
      </div>

      {/* Filtro de Año */}
      <div>
        <label htmlFor="filter-year">Año</label>
        <input
          type="text"
          inputMode="numeric"
          pattern="\d*"
          id="filter-year"
          value={filters.year}
          onChange={(e) => {
            const value = e.target.value;
            if (/^\d{0,4}$/.test(value)) {
              setFilters({ ...filters, year: value });
            }
          }}
          placeholder="Año de estreno"
        />
      </div>

      {/* Filtro de Clasificación por edad */}
      <div>
        <label htmlFor="filter-rating">Clasificación por edad</label>
        <select
          id="filter-rating"
          value={filters.rating}
          onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
        >
          <option value="">Todas</option>
          <option>APTA</option>
          <option>7</option>
          <option>12</option>
          <option>16</option>
          <option>18</option>
          <option>Por determinar</option>
        </select>
      </div>

      {/* Filtro de Valoración */}
      <div>
        <label htmlFor="filter-ratingScore">Valoración (0–5)</label>
        <select
          id="filter-ratingScore"
          value={filters.ratingScore}
          onChange={(e) => setFilters({ ...filters, ratingScore: e.target.value })}
        >
          <option value="">Todas</option>
          <option value="0">0</option>
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
          <option value="5">5</option>
          <option value="N/A">N/A</option>
        </select>
      </div>

      <button
        className="btn glass"
        onClick={() => {
          setFilters({
            genre: 'Todos',
            year: '',
            rating: '',
            ratingScore: '',
          });
          onApply();
          setShowFilters(false);
        }}
      >
        Borrar filtros
      </button>
    </aside>
  );
};

export default Filter;
