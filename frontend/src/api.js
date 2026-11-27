import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
});

/** Extrai uma mensagem legível de um erro do axios (FastAPI manda `detail` em formatos diferentes). */
export function mensagemErro(err, padrao = "Ocorreu um erro. Tente novamente.") {
  const d = err?.response?.data?.detail;
  if (!d) return err?.response ? padrao : "Não foi possível conectar ao servidor.";
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((e) => e.msg).join("; ");
  return d.mensagem || padrao;
}

const hora = (iso) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/**
 * Executa uma requisição de agendamento. Se o servidor avisar que o horário já está ocupado (409),
 * pergunta ao usuário se quer agendar mesmo assim e, se ele aceitar, repete com forcar=true.
 *
 * `enviar(forcar)` deve devolver a promise do axios.
 * Retorna `{ data }` em caso de sucesso ou `null` se o usuário desistiu.
 */
export async function comConfirmacaoDeConflito(enviar) {
  try {
    return { data: (await enviar(false)).data };
  } catch (err) {
    const d = err.response?.data?.detail;
    if (err.response?.status === 409 && d?.tipo === "conflito") {
      const linhas = d.conflitos
        .map((c) => `• ${hora(c.inicio)} → ${hora(c.fim)} — ${c.cliente} (${c.tipo_estofado})`)
        .join("\n");
      if (!window.confirm(`Já existe serviço nesse horário:\n\n${linhas}\n\nDeseja agendar mesmo assim?`)) return null;
      return { data: (await enviar(true)).data };
    }
    throw err;
  }
}
