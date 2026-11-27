import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import ptBr from "@fullcalendar/core/locales/pt-br";
import { api, comConfirmacaoDeConflito, mensagemErro } from "../api";
import Modal from "../components/Modal";

const CORES = {
  agendado: "#2563eb",
  em_andamento: "#d97706",
  concluido: "#16a34a",
  cancelado: "#9ca3af",
};

/** Ids de serviços (não cancelados) cujo horário se sobrepõe ao de outro. */
function idsEmConflito(servicos) {
  const ativos = servicos
    .filter((s) => s.status !== "cancelado")
    .map((s) => ({ id: s.id, ini: new Date(s.inicio).getTime(), fim: new Date(s.fim).getTime() }))
    .sort((a, b) => a.ini - b.ini);
  const ids = new Set();
  for (let i = 0; i < ativos.length; i++) {
    for (let j = i + 1; j < ativos.length && ativos[j].ini < ativos[i].fim; j++) {
      ids.add(ativos[i].id);
      ids.add(ativos[j].id);
    }
  }
  return ids;
}

function EventoCalendario({ arg }) {
  const { cliente, tipo, conflito, status } = arg.event.extendedProps;
  const mes = arg.view.type.startsWith("dayGrid");
  const dica = `${arg.timeText} · ${cliente} · ${tipo}${conflito ? " (horário conflitante)" : ""}`;
  const riscado = status === "cancelado" ? " cancelado" : "";

  if (mes) {
    return (
      <div className={`evento evento-linha${riscado}`} title={dica}>
        <i className="ponto" style={{ background: arg.event.backgroundColor }} />
        <span className="evento-hora">{arg.timeText}</span>
        <span className="evento-nome">{cliente}</span>
        {conflito && <span className="alerta-mes">⚠</span>}
      </div>
    );
  }
  // colunas lado a lado na semana são estreitas: nesse caso só o primeiro nome (completo no tooltip/visão do dia)
  const compacto = conflito && arg.view.type === "timeGridWeek";
  return (
    <div className={`evento evento-bloco${compacto ? " compacto" : ""}${riscado}`} title={dica}>
      <div className="evento-nome">{compacto ? cliente.split(" ")[0] : cliente}</div>
      <div className="evento-tipo">{tipo}</div>
      <div className="evento-hora">{arg.timeText}</div>
    </div>
  );
}

export default function Calendario() {
  const nav = useNavigate();
  const [eventos, setEventos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [novo, setNovo] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    const { data } = await api.get("/servicos");
    const conflitos = idsEmConflito(data);
    setEventos(
      data.map((s) => ({
        id: String(s.id),
        title: `${s.cliente.nome} · ${s.tipo_estofado}`,
        start: s.inicio,
        end: s.fim,
        color: CORES[s.status],
        classNames: conflitos.has(s.id) ? ["em-conflito"] : [],
        extendedProps: {
          cliente: s.cliente.nome,
          tipo: s.tipo_estofado,
          status: s.status,
          conflito: conflitos.has(s.id),
        },
      }))
    );
  }, []);

  useEffect(() => {
    carregar().catch((err) => alert(mensagemErro(err)));
    api.get("/clientes/opcoes").then((r) => setClientes(r.data));
    api.get("/tipos-estofado").then((r) => setTipos(r.data));
  }, [carregar]);

  const reagendar = async (info) => {
    try {
      const corpo = { inicio: info.event.startStr, fim: info.event.endStr || info.event.startStr };
      const r = await comConfirmacaoDeConflito((forcar) =>
        api.put(`/servicos/${info.event.id}`, corpo, { params: { forcar } })
      );
      if (!r) info.revert();
      else carregar();
    } catch (err) {
      info.revert();
      alert(mensagemErro(err, "Não foi possível reagendar."));
    }
  };

  const abrirNovo = (sel) => {
    // clique em um dia inteiro (visão mensal): sugere 08:00–10:00
    const dia = sel.startStr.slice(0, 10);
    setNovo({
      cliente_id: clientes[0]?.id ?? "",
      tipo_id: tipos[0]?.id ?? "",
      descricao: "",
      inicio: sel.allDay ? `${dia}T08:00` : sel.startStr.slice(0, 16),
      fim: sel.allDay ? `${dia}T10:00` : (sel.endStr || sel.startStr).slice(0, 16),
    });
  };

  const salvarNovo = async (e) => {
    e.preventDefault();
    setSalvando(true);
    try {
      const corpo = { ...novo, cliente_id: Number(novo.cliente_id), tipo_id: Number(novo.tipo_id) };
      const r = await comConfirmacaoDeConflito((forcar) => api.post("/servicos", corpo, { params: { forcar } }));
      if (r) {
        setNovo(null);
        carregar();
      }
    } catch (err) {
      alert(mensagemErro(err, "Erro ao salvar"));
    } finally {
      setSalvando(false);
    }
  };

  const set = (campo) => (e) => setNovo({ ...novo, [campo]: e.target.value });
  const pronto = clientes.length > 0 && tipos.length > 0;

  return (
    <>
      {clientes.length === 0 && <p className="aviso">Cadastre um cliente antes de agendar. <Link to="/clientes">Ir para Clientes</Link></p>}
      {tipos.length === 0 && <p className="aviso">Cadastre ao menos um tipo de estofado para agendar. <Link to="/tipos-estofado">Ir para Tipos de estofado</Link></p>}

      <div className="legenda">
        {[["agendado", "Agendado"], ["em_andamento", "Em andamento"], ["concluido", "Concluído"], ["cancelado", "Cancelado"]].map(([k, n]) => (
          <span key={k}><i style={{ background: CORES[k] }} />{n}</span>
        ))}
        <span><b className="alerta">⚠</b> Horário conflitante</span>
      </div>

      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        locale={ptBr}
        initialView="timeGridWeek"
        headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,timeGridWeek,timeGridDay" }}
        slotMinTime="07:00:00"
        slotMaxTime="20:00:00"
        height="auto"
        nowIndicator
        navLinks                   // clicar no dia abre a visão detalhada dele
        selectable
        editable
        events={eventos}
        eventContent={(arg) => <EventoCalendario arg={arg} />}
        slotEventOverlap={false}   // serviços no mesmo horário ficam lado a lado, não um por cima do outro
        eventMinHeight={34}
        dayMaxEvents={3}           // visão mensal: "+ mais" em vez de empilhar tudo
        moreLinkText={(n) => `+${n} mais`}
        select={(sel) => pronto && abrirNovo(sel)}
        eventClick={(info) => nav(`/servicos/${info.event.id}`)}
        eventDrop={reagendar}
        eventResize={reagendar}
      />

      {novo && (
        <Modal titulo="Novo agendamento" onClose={() => setNovo(null)}>
          <form onSubmit={salvarNovo}>
            <label>Cliente
              <select value={novo.cliente_id} onChange={set("cliente_id")} required>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </label>
            <label>Tipo de estofado
              <select value={novo.tipo_id} onChange={set("tipo_id")} required>
                {tipos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </label>
            <div className="grade-2">
              <label>Início
                <input type="datetime-local" value={novo.inicio} onChange={set("inicio")} required />
              </label>
              <label>Fim
                <input type="datetime-local" value={novo.fim} onChange={set("fim")} required />
              </label>
            </div>
            <label>Descrição
              <textarea value={novo.descricao} onChange={set("descricao")} rows={3} />
            </label>
            <div className="acoes">
              <button type="button" className="sec" onClick={() => setNovo(null)}>Cancelar</button>
              <button type="submit" disabled={salvando}>{salvando ? "Agendando..." : "Agendar"}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
