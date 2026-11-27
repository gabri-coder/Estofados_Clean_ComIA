"""Prepara o banco na inicialização.

- Cria as tabelas que não existem (create_all).
- Popula os tipos de estofado padrão na primeira vez.
- Migra bancos criados na versão anterior, onde o tipo do estofado e o nome do produto
  eram texto livre: os valores já usados viram registros nas novas tabelas, as linhas
  antigas passam a apontar para eles e a coluna de texto é removida.

Tudo é idempotente: pode rodar a cada inicialização.
"""

from sqlalchemy import inspect, text
from sqlalchemy.engine import Connection, Engine

from .database import Base

TIPOS_PADRAO = ["Sofá", "Colchão", "Poltrona", "Cadeira", "Tapete", "Estofado de carro", "Outro"]


def _colunas(engine: Engine, tabela: str) -> set[str]:
    return {c["name"] for c in inspect(engine).get_columns(tabela)}


def _fechar_fk(conn: Connection, tabela: str, coluna: str, ref: str, nome_fk: str) -> None:
    """Torna a coluna obrigatória e cria a FK (o SQLite não suporta ALTER de constraint)."""
    if conn.dialect.name == "mysql":
        conn.execute(text(f"ALTER TABLE {tabela} MODIFY {coluna} INTEGER NOT NULL"))
        conn.execute(
            text(f"ALTER TABLE {tabela} ADD CONSTRAINT {nome_fk} FOREIGN KEY ({coluna}) REFERENCES {ref}(id)")
        )


def _garantir(conn: Connection, tabela: str, nome: str, extra: dict, existentes: dict[str, int]) -> int:
    """Devolve o id do registro com esse nome (sem diferenciar maiúsculas), criando se preciso."""
    chave = nome.strip().casefold()
    if chave not in existentes:
        campos = ", ".join(["nome", *extra])
        valores = ", ".join([":nome", *[f":{k}" for k in extra]])
        r = conn.execute(text(f"INSERT INTO {tabela} ({campos}) VALUES ({valores})"), {"nome": nome.strip(), **extra})
        existentes[chave] = r.lastrowid
    return existentes[chave]


def _migrar_tipos(engine: Engine, seed_padrao: bool) -> None:
    legado = "tipo_estofado" in _colunas(engine, "servicos")
    if not legado and not seed_padrao:
        return
    with engine.begin() as conn:
        existentes = {r.nome.casefold(): r.id for r in conn.execute(text("SELECT id, nome FROM tipos_estofado"))}
        if seed_padrao:
            for nome in TIPOS_PADRAO:
                _garantir(conn, "tipos_estofado", nome, {"descricao": None}, existentes)
        if legado:
            if "tipo_id" not in _colunas(engine, "servicos"):
                conn.execute(text("ALTER TABLE servicos ADD COLUMN tipo_id INTEGER NULL"))
            for r in conn.execute(text("SELECT DISTINCT tipo_estofado AS nome FROM servicos")).fetchall():
                tipo_id = _garantir(conn, "tipos_estofado", r.nome or "Outro", {"descricao": None}, existentes)
                conn.execute(
                    text("UPDATE servicos SET tipo_id = :t WHERE tipo_estofado = :n"), {"t": tipo_id, "n": r.nome}
                )
    if legado:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE servicos DROP COLUMN tipo_estofado"))
            _fechar_fk(conn, "servicos", "tipo_id", "tipos_estofado", "fk_servicos_tipo")


def _migrar_produtos(engine: Engine) -> None:
    if "nome" not in _colunas(engine, "produtos_usados"):
        return
    with engine.begin() as conn:
        if "produto_id" not in _colunas(engine, "produtos_usados"):
            conn.execute(text("ALTER TABLE produtos_usados ADD COLUMN produto_id INTEGER NULL"))
        existentes = {r.nome.casefold(): r.id for r in conn.execute(text("SELECT id, nome FROM produtos"))}
        linhas = conn.execute(text("SELECT id, nome, unidade FROM produtos_usados ORDER BY id")).fetchall()
        for r in linhas:
            produto_id = _garantir(conn, "produtos", r.nome, {"unidade_padrao": r.unidade or "ml", "descricao": None}, existentes)
            conn.execute(text("UPDATE produtos_usados SET produto_id = :p WHERE id = :i"), {"p": produto_id, "i": r.id})
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE produtos_usados DROP COLUMN nome"))
        _fechar_fk(conn, "produtos_usados", "produto_id", "produtos", "fk_usados_produto")


def preparar_banco(engine: Engine) -> None:
    tabelas = set(inspect(engine).get_table_names())
    primeira_vez_tipos = "tipos_estofado" not in tabelas

    Base.metadata.create_all(engine)

    if "servicos" in tabelas:
        _migrar_tipos(engine, seed_padrao=primeira_vez_tipos)
    elif primeira_vez_tipos:
        _migrar_tipos(engine, seed_padrao=True)
    if "produtos_usados" in tabelas:
        _migrar_produtos(engine)
