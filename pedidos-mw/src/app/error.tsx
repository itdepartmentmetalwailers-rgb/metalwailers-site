'use client';

export default function Fallo({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="relative z-10 grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="titulo text-[30px] font-semibold">No se pudieron traer los pedidos</h1>
        <p className="mt-2 text-tinta-2">Suele ser la conexión.</p>
        <button className="boton boton-tinta mt-6 px-6" onClick={reset}>
          Probar de nuevo
        </button>
      </div>
    </main>
  );
}
