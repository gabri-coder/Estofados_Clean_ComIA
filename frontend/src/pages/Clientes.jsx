import { useCallback, useEffect, useState } from "react";
import { api, mensagemErro } from "../api";
import Modal from "../components/Modal";
import Paginacao from "../components/Paginacao";

const VAZIO = { nome: "", telefone: "", email: "", endereco: "", observacoes: "" };

const iniciais = (nome) =>
  nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

// Link do WhatsApp (assume Brasil quando o número não vem com DDI).
function linkWhatsApp(telefone) {
  const d = telefone.replace(/\D/g, "");
  if (d.length < 10) return null;
  return `https://wa.me/${d.length <= 11 ? "55" + d : d}`;
}

export default function Clientes() {
  const [dados, setDados] = useState(null); // { itens, total, pagina, paginas, por_pagina }
  const [busca, setBusca] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [form, setForm] = useState(null); // null = modal fechado
  const [editId, setEditId] = useState(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  // espera o usuário parar de digitar antes de buscar
  useEffect(() => {
    const t = setTimeout(() => { setBuscaAplicada(busca); setPagina(1); }, 300);
    return () => clearTimeout(t);
  }, [busca]);

  const carregar = useCallback(async () => {
    try {
      const { data } = await api.get("/clientes", {
        params: { busca: buscaAplicada || undefined, pagina, por_pagina: porPagina },
      });
      setDados(data);
      if (data.pagina !== pagina) setPagina(data.pagina); // ex.: última página ficou vazia após excluir
    } catch (err) {
      alert(mensagemErro(err));
    }
  }, [buscaAplicada, pagina, porPagina]);

  useEffect(() => { carregar(); }, [carregar]);

  const set = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });
  const fechar = useCallback(() => setForm(null), []);

  const abrirNovo = () => { setEditId(null); setForm(VAZIO); setErro(""); };
  const abrirEdicao = (c) => {
    setEditId(c.id);
    setForm(Object.fromEntries(Object.keys(VAZIO).map((k) => [k, c[k] ?? ""])));
    setErro("");
  };

  const salvar = async (e) => {
    e.preventDefault();
    setSalvando(true);
    setErro("");
    try {
      if (editId) await api.put(`/clientes/${editId}`, form);
      else await api.post("/clientes", form);
      setForm(null);
      carregar();
    } catch (err) {
      setErro(mensagemErro(err, "Erro ao salvar o cliente."));
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (c) => {
    const aviso = c.total_servicos
      ? `Remover ${c.nome}? Os ${c.total_servicos} serviço(s) dele também serão apagados.`
      : `Remover ${c.nome}?`;
    if (!confirm(aviso)) return;
    try {
      await api.delete(`/clientes/${c.id}`);
      carregar();
    } catch (err) {
      alert(mensagemErro(err, "Não foi possível excluir."));
    }
  };

  return (
    <section className="cartao">
      <div className="cabecalho-pagina">
        <div>
          <h2>Clientes</h2>
          <p className="sutil">{dados ? `${dados.total} cliente(s) ${buscaAplicada ? "encontrado(s)" : "cadastrado(s)"}` : "Carregando..."}</p>
        </div>
        <button onClick={abrirNovo}>+ Novo cliente</button>
      </div>

      <div className="barra-ferramentas">
        <input className="busca" placeholder="Buscar por nome, telefone ou e-mail..." value={busca}
          onChange={(e) => setBusca(e.target.value)} />
        <label className="inline">Por página
          <select value={porPagina} onChange={(e) => { setPorPagina(Number(e.target.value)); setPagina(1); }}>
            {[10, 20, 50].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
      </div>

      <div className="tabela-rolagem">
        <table className="tabela-clientes">
          <thead>
            <tr><th>Cliente</th><th>Contato</th><th className="col-endereco">Endereço</th><th>Serviços</th><th></th></tr>
          </thead>
          <tbody>
            {(dados?.itens ?? []).map((c) => {
              const zap = linkWhatsApp(c.telefone);
              return (
                <tr key={c.id}>
                  <td>
                    <div className="pessoa">
                      <span className="avatar">{iniciais(c.nome)}</span>
                      <div><b>{c.nome}</b>{c.email && <small>{c.email}</small>}</div>
                    </div>
                  </td>
                  <td>
                    {c.telefone}
                    {zap && <small><a href={zap} target="_blank" rel="noreferrer">WhatsApp ↗</a></small>}
                  </td>
                  <td className="col-endereco">{c.endereco || <span className="sutil">—</span>}</td>
                  <td><span className="selo">{c.total_servicos}</span></td>
                  <td className="acoes">
                    <button className="sec pequeno" onClick={() => abrirEdicao(c)}>Editar</button>
                    <button className="perigo pequeno" onClick={() => remover(c)}>Excluir</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {dados?.total === 0 && (
        <p className="vazio">{buscaAplicada ? "Nenhum cliente encontrado para essa busca." : "Nenhum cliente cadastrado ainda. Clique em “Novo cliente”."}</p>
      )}

      {dados && (
        <Paginacao pagina={dados.pagina} paginas={dados.paginas} total={dados.total}
          porPagina={dados.por_pagina} onChange={setPagina} />
      )}

      {form && (
        <Modal titulo={editId ? "Editar cliente" : "Novo cliente"} onClose={fechar}>
          <form onSubmit={salvar}>
            <label>Nome<input value={form.nome} onChange={set("nome")} required autoFocus /></label>
            <div className="grade-2">
              <label>Telefone<input value={form.telefone} onChange={set("telefone")} required placeholder="(82) 99999-0000" /></label>
              <label>E-mail<input type="email" value={form.email} onChange={set("email")} /></label>
            </div>
            <label>Endereço<input value={form.endereco} onChange={set("endereco")} /></label>
            <label>Observações<textarea rows={3} value={form.observacoes} onChange={set("observacoes")} /></label>
            {erro && <p className="aviso erro">{erro}</p>}
            <div className="acoes">
              <button type="button" className="sec" onClick={fechar}>Cancelar</button>
              <button type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
