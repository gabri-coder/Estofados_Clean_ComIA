export default function Paginacao({ pagina, paginas, total, porPagina, onChange }) {
  if (total === 0) return null;
  const de = (pagina - 1) * porPagina + 1;
  const ate = Math.min(pagina * porPagina, total);

  // janela de até 5 números de página ao redor da atual
  const ini = Math.max(1, Math.min(pagina - 2, paginas - 4));
  const fim = Math.min(paginas, ini + 4);
  const numeros = [];
  for (let n = ini; n <= fim; n++) numeros.push(n);

  return (
    <div className="paginacao">
      <span className="info">Mostrando {de}–{ate} de {total}</span>
      <div className="botoes">
        <button type="button" className="sec" disabled={pagina <= 1} onClick={() => onChange(pagina - 1)}>‹ Anterior</button>
        {numeros.map((n) => (
          <button key={n} type="button" className={n === pagina ? "" : "sec"} onClick={() => onChange(n)}>{n}</button>
        ))}
        <button type="button" className="sec" disabled={pagina >= paginas} onClick={() => onChange(pagina + 1)}>Próxima ›</button>
      </div>
    </div>
  );
}
