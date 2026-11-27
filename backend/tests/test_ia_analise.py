import unittest
from datetime import datetime, timedelta
from types import SimpleNamespace
from app.ia_analise import analisar_servicos


def servico(inicio, duracao, status="concluido", tipo="Sofá"):
    return SimpleNamespace(inicio=inicio, fim=inicio + timedelta(hours=duracao), status=status,
                           tipo=SimpleNamespace(nome=tipo))


class TestAnaliseAgenda(unittest.TestCase):
    def test_lista_vazia(self):
        resultado = analisar_servicos([])
        self.assertEqual(resultado["total_analisado"], 0)
        self.assertEqual(resultado["indicadores"]["taxa_conclusao"], 0)

    def test_exclui_cancelados_e_calcula_taxa(self):
        dados = [servico(datetime(2026, 11, 2, 9), 2),
                 servico(datetime(2026, 11, 3, 9), 1, "agendado", "Colchão"),
                 servico(datetime(2026, 11, 4, 10), 3, "cancelado", "Poltrona")]
        resultado = analisar_servicos(dados)
        self.assertEqual(resultado["total_analisado"], 2)
        self.assertEqual(resultado["indicadores"]["taxa_conclusao"], 50.0)
        self.assertEqual(resultado["indicadores"]["duracao_media_horas"], 1.5)
        self.assertEqual(sum(x["quantidade"] for x in resultado["por_tipo"]), 2)

    def test_identifica_pico(self):
        dados = [servico(datetime(2026, 11, 2, 9), 1), servico(datetime(2026, 11, 2, 10), 1),
                 servico(datetime(2026, 11, 3, 14), 1)]
        resultado = analisar_servicos(dados)
        self.assertEqual(resultado["por_dia_semana"][0]["quantidade"], 2)
        self.assertEqual(resultado["por_hora"][0]["hora"], "09:00")


if __name__ == "__main__":
    unittest.main()
