import { useCallback, useEffect, useState } from "react";
import { api, mensagemErro } from "../api";
import Modal from "./Modal";

/**
 * Tela de cadastro genérica (listar + buscar + criar + editar + excluir) usada por
 * Tipos de estofado e Produtos.
 *
 * campos:  [{ chave, rotulo, tipo?: "text"|"select", opcoes?: [], obrigatorio?, padrao?, placeholder? }]
 * colunas: [{ chave, rotulo }]
 */
export default function CadastroCrud({ titulo, descricao, endpoint, singular, campos, colunas, textoVazio }) {
  const vazio = Object.fromEntries(campos.map((c) => [c.chave, c.padrao ?? ""]));
  const [lista, setLista] = useState(null);
  const [busca, setBusca] = useState("");
  const [form, setForm] = useState(null); // null = modal fechado
  const [editId, setEditId] = useState(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const { data } = await api.get(endpoint, { params: { busca: busca || undefined } });
      setLista(data);
    } catch (err) {
      alert(mensagemErro(err));
    }
  }, [endpoint, busca]);

  useEffect(() => {
    const t = setTimeout(carregar, 250);
    return () => clearTimeout(t);
  }, [carregar]);

  const abrirNovo = () => { setEditId(null); setForm(vazio); setErro(""); };
  const abrirEdicao = (item) => {
    setEditId(item.id);
    setForm(Object.fromEntries(campos.map((c) => [c.chave, item[c.chave] ?? ""])));
    setErro("");
  };
  const fechar = useCallback(() => setForm(null), []);
  const set = (chave) => (e) => setForm({ ...form, [chave]: e.target.value });

  const salvar = async (e) => {
    e.preventDefault();
    setSalvando(true);
    setErro("");
    try {
      const corpo = { ...form };
      for (const c of campos) if (corpo[c.chave] === "" && !c.obrigatorio) corpo[c.chave] = null;
      if (editId) await api.put(`${endpoint}/${editId}`, corpo);
      else await api.post(endpoint, corpo);
      setForm(null);
      carregar();
    } catch (err) {
      setErro(mensagemErro(err, "Erro ao salvar."));
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (item) => {
    if (!confirm(`Excluir ${singular} “${item.nome}”?`)) return;
    try {
      await api.delete(`${endpoint}/${item.id}`);
      carregar();
    } catch (err) {
      alert(mensagemErro(err, "Não foi possível excluir."));
    }
  };

  return (
    <section className="cartao">
      <div className="cabecalho-pagina">
        <div>
          <h2>{titulo}</h2>
          {descricao && <p className="sutil">{descricao}</p>}
        </div>
        <button onClick={abrirNovo}>+ Novo {singular}</button>
      </div>

      <div className="barra-ferramentas">
        <input className="busca" placeholder={`Buscar ${singular}...`} value={busca} onChange={(e) => setBusca(e.target.value)} />
        {lista && <span className="sutil">{lista.length} cadastrado(s)</span>}
      </div>

      <div className="tabela-rolagem">
        <table>
          <thead>
            <tr>{colunas.map((c) => <th key={c.chave}>{c.rotulo}</th>)}<th></th></tr>
          </thead>
          <tbody>
            {(lista ?? []).map((item) => (
              <tr key={item.id}>
                {colunas.map((c, i) => (
                  <td key={c.chave}>{i === 0 ? <b>{item[c.chave]}</b> : item[c.chave] || <span className="sutil">—</span>}</td>
                ))}
                <td className="acoes">
                  <button className="sec pequeno" onClick={() => abrirEdicao(item)}>Editar</button>
                  <button className="perigo pequeno" onClick={() => remover(item)}>Excluir</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lista === null && <p className="vazio">Carregando...</p>}
      {lista?.length === 0 && (
        <p className="vazio">{busca ? "Nada encontrado para essa busca." : textoVazio}</p>
      )}

      {form && (
        <Modal titulo={editId ? `Editar ${singular}` : `Novo ${singular}`} onClose={fechar}>
          <form onSubmit={salvar}>
            {campos.map((c) => (
              <label key={c.chave}>{c.rotulo}
                {c.tipo === "select" ? (
                  <select value={form[c.chave]} onChange={set(c.chave)}>
                    {c.opcoes.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : (
                  <input value={form[c.chave]} onChange={set(c.chave)} required={c.obrigatorio}
                    placeholder={c.placeholder} autoFocus={c === campos[0]} />
                )}
              </label>
            ))}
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
