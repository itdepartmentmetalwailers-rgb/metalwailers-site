export default function Cargando() {
  return (
    <div className="relative z-10 min-h-dvh lg:pl-[248px]" aria-busy="true" aria-label="Cargando pedidos">
      <div className="fixed inset-y-0 left-0 hidden w-[248px] bg-negro lg:block" />
      <div className="h-14 bg-negro lg:hidden" />
      <div className="mx-auto max-w-[1180px] px-4 pt-6 lg:px-10 lg:pt-10">
        <div className="esqueleto h-4 w-40" />
        <div className="esqueleto mt-4 h-16 w-72" />
        <div className="mt-10 grid gap-3 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
          <div className="grid gap-3">
            <div className="esqueleto h-40" />
            <div className="esqueleto h-40" />
            <div className="esqueleto h-40" />
          </div>
          <div className="hidden gap-3 lg:grid">
            <div className="esqueleto h-32" />
            <div className="esqueleto h-32" />
          </div>
        </div>
      </div>
    </div>
  );
}
