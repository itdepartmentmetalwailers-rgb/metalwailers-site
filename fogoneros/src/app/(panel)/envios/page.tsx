import type { Metadata } from 'next';
import { Envios } from '@/components/envios/vista';
import { hoyAR } from '@/lib/periodo';
import { leerEnvios } from '@/lib/queries';

export const metadata: Metadata = {
  title: 'Envíos',
  description: 'Cuánto cobrar el envío de un fogonero según el tamaño y la localidad.',
  alternates: { canonical: '/envios' },
};

export default async function PaginaEnvios() {
  const reales = await leerEnvios();
  return <Envios inicial={reales} hoy={hoyAR()} />;
}
