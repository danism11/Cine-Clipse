import Link from 'next/link';
import Brand from './Brand';

export default function Footer() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <Brand />
        <nav aria-label="Información">
          <Link href="/info/privacy-policy">Política de privacidad</Link>
          <Link href="/info/terms-and-conditions">Términos</Link>
          <Link href="/info/contact">Contacto</Link>
        </nav>
        <small>© {new Date().getFullYear()} Cineclipse. Todos los derechos reservados.</small>
      </div>
    </footer>
  );
}
