'use client';

import Icon from '@/components/Icon';
import Link from 'next/link';
import { useAdminRedirect } from './AdminAuth';

const Dashboard = () => {
  const redirect = useAdminRedirect();
  if (redirect === null) return null; // Espera o redirige si no está autorizado

  const links = [
    { name: 'Películas', href: '/admin/movies' },
    { name: 'Horarios', href: '/admin/schedules' },
    { name: 'Comentarios', href: '/admin/comments' },
  ];

  return (
    <section className="wrap page dashboard">
      <span className="kicker">Administración</span>
      <h1>Panel de control</h1>
      {links.map((link, index) => (
        <Link key={link.name} href={link.href}>
          <span>0{index + 1}</span>
          <h2>{link.name}</h2>
          <Icon name="arrow" size={26} />
        </Link>
      ))}
    </section>
  );
};
export default Dashboard;
