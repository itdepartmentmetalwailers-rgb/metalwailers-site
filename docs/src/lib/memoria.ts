// Con las cookies bloqueadas, sólo nombrar `sessionStorage` tira error. Acá eso es "no hay nada guardado" y la página sigue.
const probar = <T>(f: () => T): T | null => { try { return f(); } catch { return null; } };
const en = (cual: () => Storage) => ({
  recordar: (clave: string) => probar(() => cual().getItem(clave)),
  guardar: (clave: string, valor: string) => { probar(() => cual().setItem(clave, valor)); },
  olvidar: (clave: string) => { probar(() => cual().removeItem(clave)); },
});

export const { recordar, guardar, olvidar } = en(() => sessionStorage);
export const enElEquipo = en(() => localStorage);
