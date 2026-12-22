const DIGITOS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function Cifra({ valor }: { valor: number | null }) {
  const escrito = valor === null ? '—' : valor.toLocaleString('es-AR');
  const letras = [...escrito];
  return (
    <span className="proportional-nums">
      <span className="sr-only">{valor === null ? 'Sin precio todavía' : `$ ${escrito}`}</span>
      <span aria-hidden="true">
        {'$\u00a0'}
        {letras.map((c, i) => {
          const n = DIGITOS.indexOf(c);
          const lugar = letras.length - i;
          return n < 0 ? (
            <span key={`s${lugar}`}>{c}</span>
          ) : (
            <span key={lugar} className="digito">
              <b>{c}</b>
              <span style={{ transform: `translateY(-${n}em)` }}>
                {DIGITOS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
