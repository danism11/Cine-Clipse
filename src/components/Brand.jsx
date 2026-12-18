import Link from 'next/link';

export default function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Cineclipse, inicio">
      <svg viewBox="0 0 44 44" width="40" height="40" fill="currentColor" aria-hidden="true">
        <path d="M42 13A21 21 0 1 0 42 31A16.9 16.9 0 1 1 42 13Z" />
        <path d="M19 13.8Q19 11.6 21 12.7L35 20.7Q37 22 35 23.3L21 31.3Q19 32.4 19 30.2Z" />
      </svg>
      Cineclipse
    </Link>
  );
}
