'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

const Login = () => {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    const res = await signIn('credentials', {
      redirect: false,
      email,
      password,
    });

    if (res.error) {
      setError('Correo electrónico o contraseña incorrectos');
    } else {
      router.push('/');
    }
  };

  return (
    <>
      <span className="kicker">Tu cuenta</span>
      <h1>Iniciar sesión</h1>
      <form onSubmit={handleSubmit}>
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        <label>
          Correo electrónico
          <input
            type="email"
            autoComplete="email"
            placeholder="usuario@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button type="submit" className="btn">
          Entrar
        </button>
      </form>
      <p>
        ¿No tienes cuenta?{' '}
        <Link href="/register" className="inline-link">
          Regístrate
        </Link>
      </p>
    </>
  );
};
export default Login;
