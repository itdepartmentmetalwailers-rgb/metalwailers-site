import { ViewTransition, type ReactNode } from 'react';

export const Pagina = ({ children }: { children: ReactNode }) => (
  <ViewTransition enter={{ corte: 'corte-entra', default: 'none' }} exit={{ corte: 'corte-sale', default: 'none' }} default="none">
    <main id="contenido">{children}</main>
  </ViewTransition>
);
