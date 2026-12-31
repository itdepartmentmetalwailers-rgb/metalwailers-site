import { expect, it } from 'vitest';
import { formatoDeAudio } from '@/lib/audio-formato';
import { webmAOgg } from '../webm-a-ogg';
import { WEBM_CORTO } from './webm-corto';

it('pasa la grabación de Chrome a nota de voz sin perder duración', () => {
  const ogg = webmAOgg(Buffer.from(WEBM_CORTO, 'base64'))!;
  expect(formatoDeAudio(ogg, '')?.mime).toBe('audio/ogg');
  expect(ogg.includes('OpusHead') && ogg.includes('OpusTags')).toBe(true);
  const ultima = ogg.lastIndexOf('OggS');
  expect(ogg[ultima + 5]).toBe(4);
  const segundos = Number(ogg.readBigUInt64LE(ultima + 6)) / 48_000;
  expect(segundos).toBeGreaterThan(0.39);
  expect(segundos).toBeLessThan(0.45);
});

it('algo que no es WebM no se convierte', () => {
  expect(webmAOgg(Buffer.from('hola esto no es audio'))).toBeNull();
  expect(webmAOgg(Buffer.alloc(0))).toBeNull();
});
