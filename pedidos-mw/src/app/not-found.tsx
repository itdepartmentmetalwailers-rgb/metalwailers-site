import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'No encontrado · Metal Wailers' };

export default function NoEncontrado() {
  return (
    <main className="relative z-10 grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="titulo text-[30px] font-semibold">Acá no hay nada</h1>
        <Link className="boton boton-tinta mt-6 px-6" href="/">
          Ir a los pedidos
        </Link>
      </div>
    </main>
  );
}
