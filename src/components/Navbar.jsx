'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import scrollToListing from './scrollToListing';
import Brand from './Brand';
import Icon from './Icon';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'administrador';
  const pathname = usePathname();
  const menu = useRef(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  useEffect(() => {
    if (isOpen) menu.current.showModal();
    else menu.current.close();
  }, [isOpen]);

  const jumpToListing = (event) => {
    if (pathname !== '/' || !document.getElementById('cartelera')) return;
    event.preventDefault();
    if (window.location.hash !== '#cartelera') {
      window.history.pushState(null, '', '#cartelera');
    }
    // El menú debe devolver el foco antes de desplazar la página.
    requestAnimationFrame(scrollToListing);
  };

  const links = (
    <>
      <Link aria-current={pathname === '/' ? 'page' : undefined} href="/">
        Inicio
      </Link>
      <Link aria-current={pathname.startsWith('/movies') ? 'page' : undefined} href="/#cartelera" scroll={false} onNavigate={jumpToListing}>
        Cartelera
      </Link>
      <Link aria-current={pathname === '/info/contact' ? 'page' : undefined} href="/info/contact">
        Contacto
      </Link>
    </>
  );
  const account = !session ? (
    <>
      <Link href="/login">
        <Icon name="user" size={18} />
        Iniciar sesión
      </Link>
      <Link href="/register" className="btn compact">
        Registrarse
      </Link>
    </>
  ) : (
    <>
      <Link href="/bills">Facturas</Link>
      {isAdmin && <Link href="/admin">Panel</Link>}
      <button className="btn compact" onClick={() => signOut({ callbackUrl: '/' })}>
        Cerrar sesión
      </button>
    </>
  );

  return (
    <header className={scrolled ? 'mast scrolled' : 'mast'}>
      <div className="wrap mast-inner">
        <Brand />
        <nav className="main-links" aria-label="Principal">
          {links}
        </nav>
        <nav className="account" aria-label="Cuenta">
          {account}
        </nav>
        <button
          className="mobile-toggle round"
          aria-haspopup="dialog"
          aria-label="Abrir menú"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(true)}
        >
          <Icon name="menu" />
        </button>
      </div>
      <dialog
        className="drawer"
        ref={menu}
        onClose={() => setIsOpen(false)}
        aria-label="Menú"
        onClick={(e) => {
          if (e.target === menu.current || e.target.closest('a,button')) setIsOpen(false);
        }}
      >
        <div>
          <button autoFocus className="round" aria-label="Cerrar menú" onClick={() => setIsOpen(false)}>
            <Icon name="close" />
          </button>
          <nav>
            {links}
            {account}
          </nav>
        </div>
      </dialog>
    </header>
  );
};

export default Navbar;
