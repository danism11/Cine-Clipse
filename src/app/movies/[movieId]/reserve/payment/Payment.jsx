'use client';

import Steps from '../Steps';
import { useRouter } from 'next/navigation';
import { confirmPayment } from '@/app/movies/actions';
import Swal from 'sweetalert2';
import useReservationStore from '../reservationStore';
import { useEffect, useState } from 'react';

const Payment = () => {
  const router = useRouter();
  const { movieId, roomId, dateHour, price, selectedSeats } = useReservationStore();

  const [pending, setPending] = useState(false);
  const ready = Boolean(movieId && roomId && dateHour && price && selectedSeats.length);

  useEffect(() => {
    if (!movieId || !roomId || !dateHour || !price || selectedSeats.length === 0) {
      router.push('/#cartelera', { scroll: false });
    }
  }, [movieId, roomId, dateHour, price, selectedSeats, router]);

  const total = (selectedSeats.length * Math.round(Number(price) * 100) / 100).toFixed(2);

  const handlePayment = async () => {
    if (!ready || pending) return;
    setPending(true);
    Swal.fire({
      title: 'Confirmando reserva...',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    const res = await confirmPayment({
      movieId,
      roomId,
      dateHour,
      price,
      seatIds: selectedSeats,
    }).catch(() => ({ success: false, error: 'Comprueba tus entradas antes de volver a intentarlo.' }));

    Swal.close();

    if (res.success) {
      Swal.fire({
        position: 'top-end',
        icon: 'success',
        title: 'Reserva confirmada (pago simulado)',
        showConfirmButton: false,
        timer: 1500,
      });

      setTimeout(() => {
        router.push('/bills');
      }, 1500);
    } else {
      setPending(false);
      Swal.fire({
        icon: 'error',
        title: 'Error al confirmar la reserva',
        text: res.error || 'Ocurrió un error inesperado',
        confirmButtonColor: '#d33',
      });
    }
  };

  return (
    <div className="wrap page payment">
      <span className="kicker">Tu reserva</span>
      <h1>Pago</h1>
      <Steps step={2} />
      <div className="payment-body">
        <section className="fields">
          <h2>Pago simulado</h2>
          <p>La reserva se registrará sin realizar ningún cobro. No se necesitan datos bancarios.</p>
          <div className="field-pair">
            <label>
              Modalidad
              <input disabled value="Demostración" />
            </label>
            <label>
              ID de sala
              <input disabled value={roomId ?? ''} />
            </label>
          </div>
          <label>
            Fecha y hora de la sesión
            <input disabled value={dateHour ? new Date(dateHour).toLocaleString('es-ES', {
              dateStyle: 'long', timeStyle: 'short'
            }) : ''} />
          </label>
          <div className="field-pair">
            <label>
              Entradas
              <input disabled value={selectedSeats.length} />
            </label>
            <label>
              Cobro real
              <input disabled value="0,00 €" />
            </label>
          </div>
        </section>
        <aside className="checkout">
          <h2>Resumen</h2>
          <div className="receipt">
            <p>
              Entradas seleccionadas <strong>{selectedSeats.length}</strong>
            </p>
            <p>
              Precio por entrada <strong>{price} €</strong>
            </p>
            <p>
              Total simulado <strong>{total} €</strong>
            </p>
          </div>
          <button onClick={handlePayment} disabled={!ready || pending} className="btn">
            Confirmar reserva
          </button>
        </aside>
      </div>
    </div>
  );
};
export default Payment;
