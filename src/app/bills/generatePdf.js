export const generatePdf = async (bill, seats) => {
  const { default: pdfMake } = await import('pdfmake/build/pdfmake');
  const pdfFonts = await import('pdfmake/build/vfs_fonts');
  pdfMake.vfs = pdfFonts.vfs;

  const formattedDate = new Date(bill.date_hour).toLocaleString(undefined, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const randomCode = `factura-${bill.bill_id}-${Date.now()}`;

  const docDefinition = {
    pageSize: 'A4',
    pageMargins: [40, 60, 40, 60],
    content: [
      {
        columns: [
          {
            width: '*',
            text: 'CineClipse',
            style: 'logo'
          },
          {
            width: 'auto',
            text: `Factura Nº ${bill.bill_id}`,
            style: 'invoiceNumber',
            alignment: 'right'
          }
        ]
      },
      { text: '\n' },
      {
        text: 'Factura simulada · Sin cobro',
        style: 'header'
      },
      { text: '\n' },
      {
        style: 'infoTable',
        table: {
          widths: ['30%', '70%'],
          body: [
            ['Película', bill.movie_title],
            ['Fecha y hora', formattedDate],
            ['Sala', `#${bill.room_number}`],
            ['Entradas', `${bill.quantity}`],
            ['Precio unitario', `${bill.ticket_price} €`],
            ['Total', `${(bill.quantity * bill.ticket_price).toFixed(2)} €`],
            ['Fecha de compra', new Date(bill.bill_date).toLocaleDateString()],
            [{ text: ' ', colSpan: 2, border: [false, false, false, false] }, ''],
            [{ text: 'Datos del cliente', colSpan: 2, style: 'sectionHeader', fillColor: '#eeeeee' }, ''],
            ['Nombre', `${bill.user_name}`],
            ['Apellidos', `${bill.user_surname}`],
            ['Correo electrónico', `${bill.user_email}`]
          ]
        },
        layout: 'lightHorizontalLines'
      },
      { text: '\nAsientos seleccionados:', style: 'subheader' },
      {
        style: 'seatTable',
        table: {
          widths: ['50%', '50%'],
          body: [
            ['Fila', 'Número'],
            ...seats.map(seat => [seat.seat_row, seat.seat_number])
          ]
        },
        layout: 'lightHorizontalLines'
      },
      { text: '\n\nDocumento de demostración sin validez comercial.', style: 'footer' },

      // QR
      {
        qr: randomCode,
        fit: 100,
        alignment: 'center',
        margin: [0, 20, 0, 0]
      },
      {
        text: 'Código QR de demostración',
        style: 'footer',
        alignment: 'center'
      }
    ],
    styles: {
      logo: {
        fontSize: 18,
        bold: true,
        color: '#336699'
      },
      invoiceNumber: {
        fontSize: 12,
        italics: true
      },
      header: {
        fontSize: 20,
        bold: true,
        margin: [0, 0, 0, 10],
        alignment: 'center',
        decoration: 'underline'
      },
      subheader: {
        fontSize: 14,
        bold: true,
        margin: [0, 20, 0, 5]
      },
      total: {
        fontSize: 16,
        bold: true,
        color: 'green'
      },
      infoTable: {
        margin: [0, 0, 0, 20]
      },
      seatTable: {
        margin: [0, 0, 0, 20]
      },
      footer: {
        fontSize: 11,
        italics: true,
        alignment: 'center',
        color: '#555'
      },
      sectionHeader: {
        bold: true,
        fontSize: 13,
        margin: [0, 5, 0, 5]
      }
    }
  };

  pdfMake.createPdf(docDefinition).download(`factura_${bill.bill_id}.pdf`);
};
