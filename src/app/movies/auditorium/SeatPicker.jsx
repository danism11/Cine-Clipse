'use client';
import { useEffect, useRef, useState } from 'react';
import { rows } from './seats';
import './seating.css';

function Chair() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 11V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5M6 19v2m12-2v2" />
      <path d="M6 14h12v-2a2 2 0 1 1 4 0v4a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-4a2 2 0 1 1 4 0z" />
    </svg>
  );
}

function SeatPicker({ seat, onChoose, onClose }) {
  const dialog = useRef(null);
  const [cursor, setCursor] = useState(seat ?? rows[5][11]);
  const [section, setSection] = useState(cursor.section);
  const focusSeat = useRef(false);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (focusSeat.current) {
      dialog.current.querySelector('[tabindex="0"]')?.focus();
      focusSeat.current = false;
    }
  }, [cursor]);

  function dismiss(place) {
    dialog.current.close();
    if (place) onChoose(place);
    else onClose();
  }
  function navigate(event, place) {
    let col = place.number - 1,
      row = place.row;
    switch (event.key) {
      case 'ArrowUp':
        row--;
        break;
      case 'ArrowDown':
        row++;
        break;
      case 'ArrowLeft':
        col--;
        break;
      case 'ArrowRight':
        col++;
        break;
      case 'Home':
        col = 0;
        break;
      case 'End':
        col = rows[row].length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const next = rows[row]?.[col];
    if (!next || next === place) return;
    focusSeat.current = true;

    setSection(next.section);
    setCursor(next);
  }
  return (
    <dialog
      className="seat-picker"
      ref={dialog}
      aria-labelledby="seat-title"
      aria-describedby="seat-note"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div className="seat-sheet">
        <header>
          <div>
            <span className="kicker">Visita virtual</span>
            <h2 id="seat-title">Seleccionar asiento</h2>
            <p id="seat-note">Elige una butaca para probar la vista. No se realizará ninguna reserva.</p>
          </div>
          <button className="round" aria-label="Cerrar selector" onClick={() => dismiss()}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="m4 4 12 12M4 16 16 4" />
            </svg>
          </button>
        </header>
        <div className="seat-zones" role="group" aria-label="Zona de la sala">
          {['Izquierda', 'Centro', 'Derecha'].map((name, i) => (
            <button
              onClick={() => {
                setSection(i);

                setCursor(seat?.section === i ? seat : rows[cursor.row][[3, 11, 19][i]]);
              }}
              key={name}
              aria-pressed={section === i}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="seat-map" data-zone={section}>
          <div className="seat-screen">Pantalla</div>
          {rows.map((row) => (
            <div
              key={row[0].letter}
              className="seat-row"
              role="group"
              aria-label={'Fila ' + row[0].letter}
            >
              <span aria-hidden="true">{row[0].letter}</span>
              {row.map((place) => (
                <button
                  key={place.id}
                  data-block={place.section}
                  aria-label={place.id}
                  aria-pressed={seat === place}
                  tabIndex={cursor === place ? 0 : -1}

                  onFocus={() => {
                    setCursor(place);
                    setSection(place.section);
                  }}
                  onKeyDown={(e) => navigate(e, place)}
                  onClick={() => dismiss(place)}
                >
                  {place.number}
                </button>
              ))}
              <span aria-hidden="true">{row[0].letter}</span>
            </div>
          ))}
        </div>
        <div className="seat-key">
          <span>
            <i />
            Butaca
          </span>
          <span>
            <i />
            Tu asiento
          </span>
          {seat && <strong>{seat.id}</strong>}
        </div>
      </div>
    </dialog>
  );
}

export function SeatControls({ seat, setSeat }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  return (
    <div className="seat-tools">
      {seat && <strong aria-live="polite">Asiento {seat.id}</strong>}
      <button ref={trigger} className="seat-choose" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Chair />
        {seat ? 'Cambiar asiento' : 'Seleccionar asiento'}
      </button>
      {seat && (
        <button
          className="seat-back"
          onClick={() => {
            setSeat(null);
            trigger.current?.focus({ preventScroll: true });
          }}
        >
          Vista general
        </button>
      )}
      {open && (
        <SeatPicker
          seat={seat}
          onClose={close}
          onChoose={(place) => {
            const hero = trigger.current.closest('.spotlight');
            if (hero.getBoundingClientRect().top < -8) hero.scrollIntoView({ behavior: 'smooth' });
            setSeat(place);
            close();
          }}
        />
      )}
    </div>
  );
}
