// Con las cookies bloqueadas, sólo nombrar `sessionStorage` tira error. Acá eso es "no hay nada guardado" y la página sigue.
const probar = <T>(f: () => T): T | null => { try { return f(); } catch { return null; } };

export const recordar = (clave: string) => probar(() => sessionStorage.getItem(clave));
export const guardar = (clave: string, valor: string) => { probar(() => sessionStorage.setItem(clave, valor)); };
export const olvidar = (clave: string) => { probar(() => sessionStorage.removeItem(clave)); };
