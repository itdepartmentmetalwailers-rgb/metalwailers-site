import { redirect } from 'next/navigation';
import { haySesion } from '@/lib/sesion';
import { Entrada } from './entrada';

export default async function Entrar() {
  if (await haySesion()) redirect('/');
  return <Entrada />;
}
