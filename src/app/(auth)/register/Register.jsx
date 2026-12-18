'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const Register = () => {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    surnames: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || 'Ocurrió un error');
    } else {
      setSuccess(data.message);
      setTimeout(() => router.push('/login'), 1000);
    }
  };

  return (
    <>
      <span className="kicker">Tu cuenta</span>
      <h1>Crear cuenta</h1>
      <form onSubmit={handleSubmit}>
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="success" role="status">
            {success}
          </p>
        )}
        <div className="field-pair">
          <label>
            Nombre
            <input name="name" autoComplete="given-name" onChange={handleChange} required />
          </label>
          <label>
            Apellidos
            <input name="surnames" autoComplete="family-name" onChange={handleChange} required />
          </label>
        </div>
        <label>
          Correo electrónico
          <input type="email" name="email" autoComplete="email" onChange={handleChange} required />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Confirmar contraseña
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            onChange={handleChange}
            required
          />
        </label>
        <button type="submit" className="btn">
          Registrarse
        </button>
      </form>
      <p>
        ¿Ya tienes cuenta?{' '}
        <Link href="/login" className="inline-link">
          Inicia sesión
        </Link>
      </p>
    </>
  );
};
export default Register;
