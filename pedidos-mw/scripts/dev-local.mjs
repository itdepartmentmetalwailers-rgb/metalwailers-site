// Levanta el panel en local con una clave de prueba propia, para no leer la real de la bóveda.
//   envkit run --only NEXT_PUBLIC_SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY -- node scripts/dev-local.mjs
// y se entra con la clave "local".
import { spawn } from 'node:child_process';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
const next = path.join(raiz, 'node_modules', 'next', 'dist', 'bin', 'next');
spawn(process.execPath, [next, 'dev', '-p', process.env.PORT ?? '3210'], {
  cwd: raiz,
  stdio: 'inherit',
  env: { ...process.env, MW_PEDIDOS_CLAVE: 'local', MW_PEDIDOS_SECRETO: 'solo-para-desarrollo-local' },
});
