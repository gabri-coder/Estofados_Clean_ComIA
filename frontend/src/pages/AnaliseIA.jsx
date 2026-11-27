import { useEffect, useState } from "react";
import { api, mensagemErro } from "../api";

function Barra({ itens, chave, rotulo }) {
  const max = Math.max(1, ...itens.map((x) => x.quantidade));
  return <div className="ia-lista">{itens.map((x) => <div className="ia-linha" key={x[chave]}>
    <div className="ia-linha-topo"><span>{x[rotulo]}</span><strong>{x.quantidade}</strong></div>
    <div className="ia-trilho"><span style={{ width: `${x.quantidade / max * 100}%` }} /></div>
  </div>)}</div>;
}

export default function AnaliseIA() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  async function carregar() {
    setCarregando(true); setErro("");
    try { setDados((await api.get("/ia/analise-agenda")).data); }
    catch (e) { setErro(mensagemErro(e, "Não foi possível gerar a análise.")); }
    finally { setCarregando(false); }
  }
  useEffect(() => { carregar(); }, []);
  return <>
    <div className="cabecalho-pagina"><div><h2>Inteligência da agenda</h2><p className="sutil">Data Science • padrões e indicadores dos serviços cadastrados</p></div><button onClick={carregar} disabled={carregando}>Atualizar análise</button></div>
    {carregando && <p className="cartao">Calculando indicadores...</p>}
    {erro && <p className="aviso erro">{erro}</p>}
    {dados && <>
      <p className="sutil">{dados.mensagem}</p>
      <div className="ia-kpis">
        <div className="cartao"><small>Serviços analisados</small><strong>{dados.total_analisado}</strong></div>
        <div className="cartao"><small>Taxa de conclusão</small><strong>{dados.indicadores.taxa_conclusao}%</strong></div>
        <div className="cartao"><small>Duração média</small><strong>{dados.indicadores.duracao_media_horas} h</strong></div>
        <div className="cartao"><small>Duração mediana</small><strong>{dados.indicadores.duracao_mediana_horas} h</strong></div>
      </div>
      {dados.total_analisado === 0 ? <div className="cartao"><p>{dados.mensagem}</p></div> : <>
        <div className="duas-colunas ia-secoes">
          <section className="cartao"><h3>Distribuição por dia da semana</h3><Barra itens={dados.por_dia_semana} chave="dia" rotulo="dia" /></section>
          <section className="cartao"><h3>Horários de início</h3><Barra itens={dados.por_hora} chave="hora" rotulo="hora" /></section>
          <section className="cartao"><h3>Tipos de estofado</h3><Barra itens={dados.por_tipo} chave="tipo" rotulo="tipo" /></section>
          <section className="cartao"><h3>Serviços por mês</h3><Barra itens={dados.por_mes} chave="mes" rotulo="mes" /></section>
        </div>
        <section className="cartao ia-insights"><h3>Insights gerados pela análise</h3><ul>{dados.insights.map((x, i) => <li key={i}>{x}</li>)}</ul></section>
      </>}
      <section className="cartao ia-sobre"><h3>Sobre o módulo de IA</h3><p>Este recurso utiliza Data Science e análise exploratória descritiva. O backend coleta os registros da agenda, remove serviços cancelados e calcula frequências, distribuição temporal, duração média/mediana e taxa de conclusão. Nenhuma API externa é chamada e nenhum dado pessoal do cliente é exibido.</p><p><b>Limitações:</b> os resultados descrevem o histórico cadastrado e não garantem previsão futura. Dados incompletos, poucos registros ou alterações na rotina podem distorcer os padrões. A análise é atualizada sob demanda.</p><p><b>Origem dos dados:</b> banco de dados operacional do próprio Estofados Clean, tabela de serviços e relacionamento com tipos de estofado. Os dados permanecem no ambiente da aplicação.</p></section>
    </>}
  </>;
}
