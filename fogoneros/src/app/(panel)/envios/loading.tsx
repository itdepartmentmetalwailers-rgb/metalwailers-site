export default function Cargando() {
  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 md:px-8 lg:grid-cols-12" aria-busy="true" aria-label="Cargando">
      <div className="esqueleto h-12 w-36 lg:col-span-12" />
      <div className="esqueleto h-80 lg:col-span-5" />
      <div className="esqueleto h-[28rem] lg:col-span-7" />
    </div>
  );
}
