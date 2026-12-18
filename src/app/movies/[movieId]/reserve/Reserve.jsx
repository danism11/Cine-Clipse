'use client';

import { useContext, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getSchedulesByMovie, getSeatsWithStatus } from '../../actions';
import { useSession } from 'next-auth/react';
import useReservationStore from './reservationStore';

import Image from 'next/image';
import Icon from '@/components/Icon';
import Steps from './Steps';
import { scenes } from '../../MovieParts';

import Link from 'next/link';
import { Artwork } from '@/components/Artwork';

const Reserve = () => {
  const { data: session, status } = useSession();
  const setReservationData = useReservationStore((state) => state.setReservationData);
  const router = useRouter();

  const params = useParams();
  const movieId = Number(params.movieId);

  const [schedules, setSchedules] = useState(null);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [seats, setSeats] = useState([]);

  // Esperar a que cargue la sesión
  useEffect(() => {
    if (status !== 'loading' && !session?.user) {
      router.push('/login');
    }
  }, [session, status, router]);

  // Cargar los horarios (schedules) de la película cuando cambia movieId
  useEffect(() => {
    if (!movieId) return;
    getSchedulesByMovie(movieId).then(setSchedules);
  }, [movieId]);

  // Cargar los asientos disponibles con su estado cuando cambia el horario seleccionado o movieId
  useEffect(() => {
    const fetchSeats = async () => {
      if (selectedSchedule && movieId) {
        const seatData = await getSeatsWithStatus(
          movieId,
          selectedSchedule.room_id,
          selectedSchedule.date_hour,
        );
        setSeats(seatData);
        setSelectedSeats([]);
      }
    };

    fetchSeats();
  }, [selectedSchedule, movieId]);

  // Función para alternar la selección de un asiento por su ID
  const toggleSeat = (seatId) => {
    setSelectedSeats((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId],
    );
  };

  const { cover } = useContext(Artwork);
  const artwork = cover?.movieId === movieId ? cover : null;
  const movieTitle = schedules?.[0]?.title ?? artwork?.title;
  // Obtener precio desde schedules
  const seatPrice = selectedSchedule?.price;

  const handleProceedToPayment = () => {
    setReservationData({
      movieId,
      roomId: selectedSchedule.room_id,
      dateHour: selectedSchedule.date_hour,
      price: selectedSchedule.price,
      selectedSeats,
    });
    router.push(`/movies/${movieId}/reserve/payment`);
  };

  if (!schedules || status === 'loading')
    return (
      <div role="status" className="loader">
        Cargando sesiones…
      </div>
    );
  const poster = artwork?.poster;
  return (
    <>
      {poster && (
        <div className="booking-art">
          <Image
            className="still"
            fill
            priority
            sizes="100vw"
            alt=""
            src={scenes[poster] || '/images/' + poster}
          />
        </div>
      )}
      <div className={'wrap booking ' + (poster ? 'with-poster' : '')}>
        {poster && (
          <div className="cover">
            <Image
              fill
              alt={'Póster de ' + movieTitle}
              priority
              sizes="(max-width:760px) 25vw, 300px"
              src={'/images/' + poster}
            />
          </div>
        )}
        <header>
          <span className="kicker">Reserva de asientos</span>
          <h1 className="feature-title">{movieTitle || 'Horarios'}</h1>
        </header>
        <section className="auditorium">
          <Steps step={1} />
          {schedules.length > 0 && <h2>Horarios disponibles</h2>}
          {!schedules.length && (
            <div className="no-sessions">
              <p role="status">No hay sesiones disponibles para esta película.</p>
              <Link className="btn glass" href="/#cartelera" scroll={false}>Volver a la cartelera</Link>
            </div>
          )}
          <div className="sessions">
            {schedules.map((sch, index) => (
              <button
                key={sch.room_id + '-' + sch.date_hour + '-' + index}
                onClick={() => {
                  setSelectedSchedule(sch);
                  setSeats([]);
                }}
                aria-pressed={
                  selectedSchedule?.date_hour === sch.date_hour &&
                  selectedSchedule?.room_id === sch.room_id
                }
              >
                {new Date(sch.date).toLocaleDateString('es-ES')}
                <strong>{sch.time.slice(0, 5)}</strong>
              </button>
            ))}
          </div>
          {seats.length > 0 && (
            <>
              <h2>Selecciona tus asientos</h2>
              <div className="screen">Pantalla</div>
              <div className="seats">
                {seats.map((seat) => (
                  <button
                    key={seat.seat_id}
                    disabled={seat.status === 1}
                    onClick={() => toggleSeat(seat.seat_id)}
                    aria-pressed={selectedSeats.includes(seat.seat_id)}
                    aria-label={`Fila ${seat.seat_row}, número ${seat.seat_number}`}
                    title={`Fila ${seat.seat_row}, Número ${seat.seat_number}`}
                  >
                    {seat.status === 1 ? (
                      <Icon name="close" size={14} />
                    ) : selectedSeats.includes(seat.seat_id) ? (
                      <Icon name="check" size={18} />
                    ) : (
                      seat.seat_number
                    )}
                  </button>
                ))}
              </div>
              <div className="legend">
                <span>Libre</span>
                <span>Seleccionado</span>
                <span>Ocupado</span>
              </div>
            </>
          )}
        </section>
        {selectedSchedule && (
          <aside className="checkout">
            <h2>Tu reserva</h2>
            <div className="receipt" aria-live="polite">
              {selectedSeats.length > 0 && (
                <>
                  <div className="seat-tags">
                    {seats
                      .filter((seat) => selectedSeats.includes(seat.seat_id))
                      .map((seat) => (
                        <span key={seat.seat_id}>
                          Fila {seat.seat_row} · Nº {seat.seat_number}
                        </span>
                      ))}
                  </div>
                  <p>
                    Asientos seleccionados <strong>{selectedSeats.length}</strong>
                  </p>
                  <p>
                    Precio por unidad <strong>{seatPrice} €</strong>
                  </p>
                  <p>
                    Total <strong>{selectedSeats.length * seatPrice} €</strong>
                  </p>
                </>
              )}
            </div>
            <button
              disabled={selectedSeats.length === 0}
              onClick={handleProceedToPayment}
              className="btn"
            >
              Proceder al pago <Icon name="arrow" />
            </button>
          </aside>
        )}
      </div>
    </>
  );
};
export default Reserve;
