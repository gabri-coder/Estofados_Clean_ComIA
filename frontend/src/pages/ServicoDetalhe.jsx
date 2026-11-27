import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, comConfirmacaoDeConflito, mensagemErro } from "../api";

const STATUS = {
  agendado: "Agendado",
  em_andamento: "Em andamento",
  concluido: "Concluído",
  cancelado: "Cancelado",
};
const DIAG_VAZIO = { condicao_encontrada: "", procedimento_realizado: "", observacoes: "", produtos: [] };

export default function ServicoDetalhe() {
  const { id } = useParams();
  const nav = useNavigate();
  const [servico, setServico] = useState(null);
  const [diag, setDiag] = useState(DIAG_VAZIO);
  const [msg, setMsg] = useState("");
  const [catalogo, setCatalogo] = useState([]); // produtos cadastrados

  const aplicar = (s) => {
    setServico(s);
    setDiag(
      s.diagnostico
        ? { ...s.diagnostico, observacoes: s.diagnostico.observacoes ?? "" }
        : DIAG_VAZIO
    );
  };

  useEffect(() => { api.get(`/servicos/${id}`).then((r) => aplicar(r.data)); }, [id]);
  useEffect(() => { api.get("/produtos").then((r) => setCatalogo(r.data)); }, []);

  if (!servico) return <p>Carregando...</p>;

  const mudarStatus = async (status) => {
    try {
      // reativar um serviço cancelado pode cair em horário já ocupado
      const r = await comConfirmacaoDeConflito((forcar) => api.put(`/servicos/${id}`, { status }, { params: { forcar } }));
      if (r) setServico(r.data);
    } catch (err) {
      alert(mensagemErro(err, "Não foi possível alterar o status."));
    }
  };

  const remover = async () => {
    if (confirm("Excluir este serviço?")) {
      await api.delete(`/servicos/${id}`);
      nav("/");
    }
  };

  const setProduto = (i, campo, valor) =>
    setDiag({ ...diag, produtos: diag.produtos.map((p, j) => (j === i ? { ...p, [campo]: valor } : p)) });

  // ao escolher um produto do cadastro, já sugere a unidade padrão dele
  const escolherProduto = (i, produtoId) => {
    const prod = catalogo.find((c) => c.id === Number(produtoId));
    setDiag({
      ...diag,
      produtos: diag.produtos.map((p, j) =>
        j === i ? { ...p, produto_id: produtoId, unidade: prod ? prod.unidade_padrao : p.unidade } : p
      ),
    });
  };

  const salvarDiagnostico = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...diag,
        produtos: diag.produtos.map(({ produto_id, quantidade, unidade }) => ({
          produto_id: Number(produto_id),
          unidade,
          quantidade: Number(quantidade),
        })),
      };
      const { data } = await api.put(`/servicos/${id}/diagnostico`, payload);
      aplicar(data);
      setMsg("Diagnóstico salvo!");
      setTimeout(() => setMsg(""), 2500);
    } catch (err) {
      alert(mensagemErro(err, "Não foi possível salvar o diagnóstico."));
    }
  };

  const fmt = (d) => new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

  return (
    <div className="duas-colunas">
      <section className="cartao">
        <h2>{servico.tipo_estofado}</h2>
        <p><b>Cliente:</b> {servico.cliente.nome} · {servico.cliente.telefone}</p>
        {servico.cliente.endereco && <p><b>Endereço:</b> {servico.cliente.endereco}</p>}
        <p><b>Horário:</b> {fmt(servico.inicio)} → {fmt(servico.fim)}</p>
        {servico.descricao && <p><b>Descrição:</b> {servico.descricao}</p>}
        <label>Status
          <select value={servico.status} onChange={(e) => mudarStatus(e.target.value)}>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <div className="acoes">
          <button className="sec" onClick={() => nav("/")}>Voltar à agenda</button>
          <button className="perigo" onClick={remover}>Excluir serviço</button>
        </div>
      </section>

      <form className="cartao" onSubmit={salvarDiagnostico}>
        <h2>Diagnóstico do serviço</h2>
        <label>Condição encontrada
          <textarea rows={3} required value={diag.condicao_encontrada}
            onChange={(e) => setDiag({ ...diag, condicao_encontrada: e.target.value })}
            placeholder="Ex.: manchas de gordura, odor, mofo..." />
        </label>
        <label>O que foi feito
          <textarea rows={3} required value={diag.procedimento_realizado}
            onChange={(e) => setDiag({ ...diag, procedimento_realizado: e.target.value })}
            placeholder="Ex.: higienização com extratora, impermeabilização..." />
        </label>

        <h3>Produtos utilizados</h3>
        {catalogo.length === 0 && (
          <p className="aviso">Nenhum produto cadastrado. <Link to="/produtos">Cadastre os produtos</Link> para usá-los aqui.</p>
        )}
        {diag.produtos.map((p, i) => (
          <div className="linha-produto" key={i}>
            <select value={p.produto_id} required onChange={(e) => escolherProduto(i, e.target.value)}>
              <option value="">Selecione o produto...</option>
              {catalogo.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
            <input type="number" step="any" min="0" placeholder="Qtd" value={p.quantidade} required
              onChange={(e) => setProduto(i, "quantidade", e.target.value)} />
            <select value={p.unidade} onChange={(e) => setProduto(i, "unidade", e.target.value)}>
              {["ml", "L", "g", "kg", "un"].map((u) => <option key={u}>{u}</option>)}
            </select>
            <button type="button" className="perigo"
              onClick={() => setDiag({ ...diag, produtos: diag.produtos.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" className="sec" disabled={catalogo.length === 0}
          onClick={() => setDiag({ ...diag, produtos: [...diag.produtos, { produto_id: "", quantidade: "", unidade: "ml" }] })}>
          + Adicionar produto
        </button>

        <label>Observações
          <textarea rows={2} value={diag.observacoes}
            onChange={(e) => setDiag({ ...diag, observacoes: e.target.value })} />
        </label>
        <div className="acoes">
          {msg && <span className="ok">{msg}</span>}
          <button type="submit">Salvar diagnóstico</button>
        </div>
      </form>
    </div>
  );
}
