'use client';

import { Banknote, LayoutList, LogOut, Plus, Sun } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { guardar, salir } from '@/app/acciones';
import { armarHoy, type Pedido, type Tablero } from '@/lib/pedidos';
import { Detalle, Nuevo } from './hoja';
import { Cobros, Hoy, Pedidos } from './vistas';

type Vista = 'hoy' | 'pedidos' | 'cobros';
type Aviso = { id: number; texto: string; deshacer?: () => void; dura: number };

type Contexto = {
  pedidos: Pedido[];
  hoy: string;
  tablero: Tablero;
  aplicar: (siguiente: Pedido, texto: string) => void;
  crear: (pedido: Pedido) => void;
  abrir: (id: string) => void;
  nuevo: () => void;
  ir: (v: Vista) => void;
  ahora: () => string;
  id: () => string;
};

const Ctx = createContext<Contexto | null>(null);

export function usePanel(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePanel fuera del panel');
  return c;
}

const VISTAS: { id: Vista; nombre: string; Icono: typeof Sun }[] = [
  { id: 'hoy', nombre: 'Hoy', Icono: Sun },
  { id: 'pedidos', nombre: 'Pedidos', Icono: LayoutList },
  { id: 'cobros', nombre: 'Cobros', Icono: Banknote },
];

export function Panel({ inicial, hoy, demo }: { inicial: Pedido[]; hoy: string; demo: boolean }) {
  const router = useRouter();
  const [pedidos, setPedidos] = useState(inicial);
  const [vista, setVista] = useState<Vista>('hoy');
  const [hoja, setHoja] = useState<{ tipo: 'pedido'; id: string } | { tipo: 'nuevo' } | null>(null);
  const [cerrando, setCerrando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const cola = useRef(new Map<string, Promise<unknown>>());
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ref = useRef(pedidos);
  useEffect(() => {
    ref.current = pedidos;
  }, [pedidos]);

  // Lo que llega del servidor (otra persona cargó algo) reemplaza lo local; sólo se pide con la cola vacía.
  const [llegado, setLlegado] = useState(inicial);
  if (llegado !== inicial) {
    setLlegado(inicial);
    setPedidos(inicial);
  }

  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible' && cola.current.size === 0) router.refresh();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [router]);

  const avisar = useCallback((texto: string, deshacer?: () => void) => {
    if (reloj.current) clearTimeout(reloj.current);
    const dura = deshacer ? 6500 : 3200;
    const id = Date.now();
    setAviso({ id, texto, deshacer, dura });
    reloj.current = setTimeout(() => setAviso((a) => (a?.id === id ? null : a)), dura);
  }, []);

  const poner = useCallback((p: Pedido) => {
    setPedidos((lista) => (lista.some((x) => x.id === p.id) ? lista.map((x) => (x.id === p.id ? p : x)) : [p, ...lista]));
  }, []);

  // Los guardados de un mismo pedido salen en fila: si llegaran cruzados, ganaría el viejo.
  const mandar = useCallback(
    (p: Pedido, alFallar: () => void) => {
      const antes = cola.current.get(p.id) ?? Promise.resolve();
      const esta: Promise<unknown> = antes
        .then(() => guardar(p))
        .then((r) => {
          if (!r.ok) throw new Error('no guardó');
        })
        .catch(() => {
          alFallar();
          avisar('No se guardó. Revisá la conexión y probá de nuevo');
        })
        .finally(() => {
          if (cola.current.get(p.id) === esta) cola.current.delete(p.id);
        });
      cola.current.set(p.id, esta);
    },
    [avisar],
  );

  const aplicar = useCallback(
    (siguiente: Pedido, texto: string) => {
      const previo = ref.current.find((x) => x.id === siguiente.id);
      if (!previo || previo === siguiente) return;
      poner(siguiente);
      mandar(siguiente, () => poner(previo));
      navigator.vibrate?.(8);
      avisar(texto, () => {
        poner(previo);
        mandar(previo, () => poner(siguiente));
        avisar('Deshecho');
      });
    },
    [avisar, mandar, poner],
  );

  const quitar = useCallback((id: string) => setPedidos((lista) => lista.filter((x) => x.id !== id)), []);

  const crear = useCallback(
    (pedido: Pedido) => {
      poner(pedido);
      mandar(pedido, () => quitar(pedido.id));
      avisar('Pedido creado', () => {
        quitar(pedido.id);
        mandar({ ...pedido, archivado: true }, () => poner(pedido));
        avisar('Deshecho');
      });
    },
    [avisar, mandar, poner, quitar],
  );

  const cerrar = useCallback(() => {
    setCerrando(true);
    setTimeout(() => {
      setHoja(null);
      setCerrando(false);
    }, 250);
  }, []);

  // El "atrás" del celular cierra la hoja en vez de sacar a la persona del panel.
  const abrirHoja = useCallback((h: NonNullable<typeof hoja>) => {
    if (!history.state?.hoja) history.pushState({ hoja: true }, '');
    setCerrando(false);
    setHoja(h);
  }, []);

  useEffect(() => {
    const alVolver = () => cerrar();
    window.addEventListener('popstate', alVolver);
    return () => window.removeEventListener('popstate', alVolver);
  }, [cerrar]);

  const pedirCierre = useCallback(() => {
    if (history.state?.hoja) history.back();
    else cerrar();
  }, [cerrar]);

  useEffect(() => {
    if (!hoja) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') pedirCierre();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [hoja, pedirCierre]);

  const vivos = useMemo(() => pedidos.filter((p) => !p.archivado), [pedidos]);
  const tablero = useMemo(() => armarHoy(vivos, hoy), [vivos, hoy]);

  const valor = useMemo<Contexto>(
    () => ({
      pedidos: vivos,
      hoy,
      tablero,
      aplicar,
      crear,
      abrir: (id) => abrirHoja({ tipo: 'pedido', id }),
      nuevo: () => abrirHoja({ tipo: 'nuevo' }),
      ir: (v) => {
        setVista(v);
        window.scrollTo({ top: 0 });
      },
      ahora: () => new Date().toISOString(),
      id: () => crypto.randomUUID(),
    }),
    [vivos, hoy, tablero, aplicar, crear, abrirHoja],
  );

  const abierto = hoja?.tipo === 'pedido' ? vivos.find((p) => p.id === hoja.id) : null;
  const cuentas: Record<Vista, number> = { hoy: tablero.paraHoy.length + tablero.porConfirmar.length, pedidos: 0, cobros: 0 };

  async function cerrarSesion() {
    await salir();
    router.replace('/entrar');
  }

  return (
    <Ctx.Provider value={valor}>
      <div className="relative z-10 min-h-dvh lg:pl-[248px]">
        <aside className="oscuro fixed inset-y-0 left-0 hidden w-[248px] flex-col bg-negro p-4 text-white lg:flex" style={{ backgroundImage: 'radial-gradient(420px 260px at 0% 0%, rgb(255 255 255 / .1), transparent 70%)' }}>
          <Marca demo={demo} />
          <nav className="mt-8 grid gap-1" aria-label="Secciones">
            {VISTAS.map(({ id, nombre, Icono }) => (
              <button key={id} className="riel-item" aria-current={vista === id ? 'page' : undefined} onClick={() => valor.ir(id)}>
                <Icono size={18} strokeWidth={2} />
                <span className="flex-1">{nombre}</span>
                {cuentas[id] > 0 && <span className="cuenta">{cuentas[id]}</span>}
              </button>
            ))}
          </nav>
          <button className="boton boton-claro mt-6 w-full" onClick={valor.nuevo}>
            <Plus size={18} strokeWidth={2.4} />
            Nuevo pedido
          </button>
          <button className="riel-item mt-auto" onClick={cerrarSesion}>
            <LogOut size={18} />
            Salir
          </button>
        </aside>

        <header className="oscuro sticky top-0 z-30 flex h-14 items-center justify-between bg-negro pl-4 pr-1 text-white lg:hidden" style={{ paddingTop: 'env(safe-area-inset-top)', height: 'calc(56px + env(safe-area-inset-top))' }}>
          <Marca demo={demo} chica />
          <button className="icono-boton" onClick={cerrarSesion} aria-label="Salir">
            <LogOut size={18} />
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1180px] px-4 pb-32 pt-6 lg:px-10 lg:pb-16 lg:pt-10" key={vista}>
          {vista === 'hoy' && <Hoy />}
          {vista === 'pedidos' && <Pedidos />}
          {vista === 'cobros' && <Cobros />}
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-hueso/90 px-3 pt-1.5 backdrop-blur-xl lg:hidden" style={{ paddingBottom: 'calc(6px + env(safe-area-inset-bottom))' }} aria-label="Secciones">
          <div className="mx-auto flex max-w-[520px] items-center gap-1">
            {VISTAS.map(({ id, nombre, Icono }) => (
              <button key={id} className="pestana" aria-current={vista === id ? 'page' : undefined} onClick={() => valor.ir(id)}>
                <Icono size={21} strokeWidth={1.9} />
                {nombre}
                {cuentas[id] > 0 && <span className="absolute right-[calc(50%-22px)] top-1 h-2 w-2 rounded-full bg-oxido" />}
              </button>
            ))}
            <button className="boton boton-tinta ml-1 h-[52px] px-5" onClick={valor.nuevo}>
              <Plus size={19} strokeWidth={2.4} />
              Nuevo
            </button>
          </div>
        </nav>
      </div>

      {hoja && (
        <div className={cerrando ? 'cerrando' : undefined}>
          <div className="velo" onClick={pedirCierre} />
          {hoja.tipo === 'nuevo' && <Nuevo cerrar={pedirCierre} />}
          {hoja.tipo === 'pedido' && abierto && <Detalle pedido={abierto} cerrar={pedirCierre} />}
        </div>
      )}

      {aviso && (
        <div className="aviso" key={aviso.id} role="status" style={{ ['--dura' as string]: `${aviso.dura}ms`, paddingRight: aviso.deshacer ? 6 : 18, minHeight: 48 }}>
          <span className="truncate">{aviso.texto}</span>
          {aviso.deshacer && (
            <button className="aviso-deshacer" onClick={aviso.deshacer}>
              Deshacer
            </button>
          )}
        </div>
      )}
    </Ctx.Provider>
  );
}

function Marca({ demo, chica }: { demo: boolean; chica?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" width={chica ? 34 : 44} height={chica ? 34 : 44} />
      <div className="leading-tight">
        <div className="titulo text-[15px] font-semibold tracking-[0.08em]">METAL WAILERS</div>
        <div className="text-[12px] text-white/55">{demo ? 'Pedidos · datos de prueba' : 'Pedidos'}</div>
      </div>
    </div>
  );
}

export function Seccion({ titulo, cuenta, children, tono }: { titulo: string; cuenta?: number; children: ReactNode; tono?: 'oxido' | 'verde' | 'ambar' }) {
  const color = tono === 'oxido' ? 'text-oxido' : tono === 'verde' ? 'text-verde' : tono === 'ambar' ? 'text-ambar' : 'text-tinta';
  return (
    <section>
      <h2 className={`titulo mb-3 flex items-baseline gap-2 text-[19px] font-semibold ${color}`}>
        {titulo}
        {cuenta != null && <span className="cifra text-[15px] font-medium text-tinta-3">{cuenta}</span>}
      </h2>
      {children}
    </section>
  );
}
