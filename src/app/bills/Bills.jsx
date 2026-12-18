'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { getBillsByUserId, getSeatsByBillId } from './actions';
import Icon from '@/components/Icon';
import { generatePdf } from './generatePdf';

const Bills = () => {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [bills, setBills] = useState([]);
  const [seatsByBill, setSeatsByBill] = useState({});
  const [loadingBills, setLoadingBills] = useState(true);

  // Redirigir si no hay sesión
  useEffect(() => {
    if (status !== 'loading' && !session?.user) {
      router.push('/login');
    }
  }, [session, status, router]);

  useEffect(() => {
    let cancelled = false;
    setBills([]);
    setSeatsByBill({});
    setLoadingBills(true);
    const fetchBills = async () => {
      if (!session?.user?.id) {
        setLoadingBills(false); // Finaliza carga si no hay sesión
        return;
      }

      try {
        const billsData = await getBillsByUserId();
        const seatDataMap = {};

        for (const bill of billsData) {
          if (cancelled) return;
          const seatList = await getSeatsByBillId(bill.bill_id);
          seatDataMap[bill.bill_id] = seatList;
        }

        if (cancelled) return;
        setBills(billsData);
        setSeatsByBill(seatDataMap);
      } catch {
        if (cancelled) return;
        setBills([]);
        setSeatsByBill({});
      } finally {
        if (!cancelled) setLoadingBills(false);
      }
    };

    if (session?.user?.id) {
      fetchBills();
    } else {
      setLoadingBills(false); // Si no hay sesión, no cargamos facturas
    }
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  if (!session?.user?.id || status === 'loading' || loadingBills) {
    return (
      <div role="status" className="loader">
        Cargando tus facturas...
      </div>
    );
  }

  return (
    <section className="wrap page invoices">
      <span className="kicker">Tu cuenta</span>
      <h1>Tus facturas</h1>
      {bills.length === 0 && <p className="empty">No tienes facturas registradas.</p>}
      {bills.map((bill) => (
        <article key={bill.bill_id} className="invoice">
          <div>
            <h2>{bill.movie_title}</h2>
            <p>
              Sala #{bill.room_number} ·{' '}
              {new Date(bill.date_hour).toLocaleString(undefined, {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              })}
            </p>
            <div className="seat-tags">
              {(seatsByBill[bill.bill_id] || []).map((seat, index) => (
                <span key={index}>
                  Fila {seat.seat_row} · Nº {seat.seat_number}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p>
              {bill.quantity} {bill.quantity === 1 ? 'entrada' : 'entradas'} × {bill.ticket_price} €
            </p>
            <strong>Total simulado {(bill.quantity * bill.ticket_price).toFixed(2)} €</strong>
            <p>Factura del {new Date(bill.bill_date).toLocaleDateString()}</p>
          </div>
          <button
            className="btn glass compact"
            onClick={() => generatePdf(bill, seatsByBill[bill.bill_id] || [])}
          >
            <Icon name="download" size={17} /> Descargar PDF
          </button>
        </article>
      ))}
    </section>
  );
};
export default Bills;
