import { notFound } from 'next/navigation';
import { Banco } from './banco';

// Banco de pruebas de la película (`/banco?t=2.1`): lo usa `scripts/capturas.mjs`. En producción no existe.
export default function Pagina() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Banco />;
}
