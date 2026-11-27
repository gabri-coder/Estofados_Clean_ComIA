"""Módulo de Data Science: análise exploratória da agenda de serviços."""
from collections import Counter
from statistics import mean, median

DIAS = ["segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"]


def analisar_servicos(servicos):
    """Resume serviços reais do banco; não utiliza dados pessoais dos clientes."""
    validos = [s for s in servicos if s.status != "cancelado"]
    if not validos:
        return {
            "total_analisado": 0,
            "mensagem": "Ainda não há serviços válidos suficientes para gerar a análise.",
            "indicadores": {"concluidos": 0, "agendados": 0, "em_andamento": 0, "taxa_conclusao": 0,
                            "duracao_media_horas": 0, "duracao_mediana_horas": 0},
            "por_dia_semana": [], "por_hora": [], "por_tipo": [], "por_mes": [],
            "insights": ["Cadastre serviços na agenda para começar a identificar padrões."],
        }

    dias = Counter(s.inicio.weekday() for s in validos)
    horas = Counter(s.inicio.hour for s in validos)
    tipos = Counter(s.tipo.nome if s.tipo else "Não informado" for s in validos)
    meses = Counter(s.inicio.strftime("%Y-%m") for s in validos)
    duracoes = [max(0, (s.fim - s.inicio).total_seconds() / 3600) for s in validos]
    concluidos = sum(s.status == "concluido" for s in validos)
    status_count = Counter(s.status for s in validos)
    pico_dia = max(dias, key=dias.get)
    pico_hora = max(horas, key=horas.get)
    pico_tipo = tipos.most_common(1)[0][0]
    insights = [
        f"Maior concentração semanal: {DIAS[pico_dia]} ({dias[pico_dia]} serviço(s)).",
        f"Horário mais frequente de início: {pico_hora:02d}:00 ({horas[pico_hora]} serviço(s)).",
        f"Tipo de estofado mais atendido: {pico_tipo} ({tipos[pico_tipo]} serviço(s)).",
    ]
    if len(validos) < 10:
        insights.append("Amostra pequena: interprete os padrões como indicativos, não como previsão definitiva.")
    else:
        insights.append("A amostra já permite observar padrões descritivos; atualize a análise conforme novos serviços forem registrados.")

    return {
        "total_analisado": len(validos),
        "mensagem": "Análise calculada a partir dos registros atuais da agenda. Serviços cancelados foram excluídos.",
        "indicadores": {
            "concluidos": status_count.get("concluido", 0),
            "agendados": status_count.get("agendado", 0),
            "em_andamento": status_count.get("em_andamento", 0),
            "taxa_conclusao": round(concluidos / len(validos) * 100, 1),
            "duracao_media_horas": round(mean(duracoes), 2),
            "duracao_mediana_horas": round(median(duracoes), 2),
        },
        "por_dia_semana": [{"dia": DIAS[d], "quantidade": dias.get(d, 0)} for d in range(7)],
        "por_hora": [{"hora": f"{h:02d}:00", "quantidade": horas.get(h, 0)} for h in sorted(horas)],
        "por_tipo": [{"tipo": k, "quantidade": v} for k, v in tipos.most_common()],
        "por_mes": [{"mes": k, "quantidade": v} for k, v in sorted(meses.items())],
        "insights": insights,
    }
