import localFont from 'next/font/local';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ArtworkProvider from '@/components/Artwork';
import { Provider } from './Provider';

const body = localFont({
  src: './fonts/manrope-latin-wght-normal.woff2',
  weight: '200 800',
  variable: '--body',
});
const display = localFont({
  src: './fonts/anton-latin-400-normal.woff2',
  weight: '400',
  variable: '--display',
});

export const metadata = {
  title: 'Cineclipse',
  description: 'Consulta la cartelera de Cineclipse, elige tu sesión y reserva tus entradas.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={body.variable + ' ' + display.variable}>
      <body>
        <Provider>
          <a className="skip" href="#contenido">
            Saltar al contenido
          </a>
          <Navbar />
          <main id="contenido">
            <ArtworkProvider>{children}</ArtworkProvider>
          </main>
          <Footer />
        </Provider>
      </body>
    </html>
  );
}
