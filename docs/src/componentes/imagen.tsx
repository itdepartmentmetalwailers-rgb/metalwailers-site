type Formato = '16x9' | '4x5';
type Props = { slug: string; formato: Formato; celu?: Formato; alt: string; sizes: string; prioridad?: boolean; className?: string };
const ANCHOS = { '16x9': [960, 1440, 1920], '4x5': [400, 800, 1024] } as const;
const MEDIDAS = { '16x9': [1920, 1080], '4x5': [1024, 1280] } as const;

export function Imagen({ slug, formato, celu, alt, sizes, prioridad, className }: Props) {
  const fuentes = (ext: string, f: Formato = formato) => ANCHOS[f].map((a) => `/renders/${slug}-${f}-${a}.${ext} ${a}w`).join(', ');
  const [width, height] = MEDIDAS[formato];
  return (
    <picture className={className}>
      {celu && ['avif', 'webp'].map((ext) => <source key={ext} media="(max-width: 899px)" type={`image/${ext}`} srcSet={fuentes(ext, celu)} sizes="100vw" />)}
      <source type="image/avif" srcSet={fuentes('avif')} sizes={sizes} />
      <img src={`/renders/${slug}-${formato}-${ANCHOS[formato][1]}.webp`} srcSet={fuentes('webp')} sizes={sizes} alt={alt} width={width} height={height} loading={prioridad ? 'eager' : 'lazy'} fetchPriority={prioridad ? 'high' : 'auto'} decoding="async" />
    </picture>
  );
}
