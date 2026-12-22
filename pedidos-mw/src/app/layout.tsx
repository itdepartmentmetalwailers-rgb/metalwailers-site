import type { Metadata, Viewport } from 'next';
import { Geist, Oxanium } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const texto = Geist({ variable: '--fuente-texto', subsets: ['latin', 'latin-ext'], display: 'swap' });
const titulo = Oxanium({ variable: '--fuente-titulo', subsets: ['latin', 'latin-ext'], weight: ['500', '600', '700'], display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://crm.metalwailers.com'),
  title: 'Pedidos · Metal Wailers',
  description: 'Los pedidos del taller de Metal Wailers: qué hay que hacer hoy, qué está frenado y qué falta cobrar.',
  applicationName: 'Pedidos MW',
  robots: { index: false, follow: false },
  openGraph: { type: 'website', locale: 'es_AR', url: '/', siteName: 'Metal Wailers', title: 'Pedidos · Metal Wailers', description: 'Qué hay que hacer hoy, qué está frenado y qué falta cobrar.' },
  twitter: { card: 'summary_large_image' },
  appleWebApp: { capable: true, title: 'Pedidos MW', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  themeColor: '#0c0c0d',
  colorScheme: 'light',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${texto.variable} ${titulo.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
