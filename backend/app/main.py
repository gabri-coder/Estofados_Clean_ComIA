import math

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models, schemas
from .database import engine, get_db
from .migracao import preparar_banco
from .ia_analise import analisar_servicos

preparar_banco(engine)

app = FastAPI(title="Estofados Clean API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_or_404(db: Session, model, obj_id: int):
    obj = db.get(model, obj_id)
    if not obj:
        raise HTTPException(404, f"{model.__name__} não encontrado")
    return obj


def garantir_nome_unico(db: Session, model, nome: str, ignorar_id: int | None = None):
    q = select(model.id).where(func.lower(model.nome) == nome.strip().lower())
    if ignorar_id:
        q = q.where(model.id != ignorar_id)
    if db.scalar(q) is not None:
        raise HTTPException(409, f"Já existe um cadastro chamado “{nome}”.")


# ======================= Clientes =======================
@app.get("/clientes", response_model=schemas.ClientePagina)
def listar_clientes(
    busca: str | None = None,
    pagina: int = Query(1, ge=1),
    por_pagina: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    filtro = []
    if busca:
        termo = f"%{busca.strip()}%"
        filtro.append(
            models.Cliente.nome.ilike(termo)
            | models.Cliente.telefone.ilike(termo)
            | models.Cliente.email.ilike(termo)
        )

    total = db.scalar(select(func.count()).select_from(models.Cliente).where(*filtro)) or 0
    paginas = max(1, math.ceil(total / por_pagina))
    pagina = min(pagina, paginas)

    q = (
        select(models.Cliente, func.count(models.Servico.id))
        .outerjoin(models.Servico, models.Servico.cliente_id == models.Cliente.id)
        .where(*filtro)
        .group_by(models.Cliente.id)
        .order_by(models.Cliente.nome, models.Cliente.id)
        .limit(por_pagina)
        .offset((pagina - 1) * por_pagina)
    )
    itens = [
        schemas.ClienteLista.model_validate(c).model_copy(update={"total_servicos": n})
        for c, n in db.execute(q).all()
    ]
    return schemas.ClientePagina(itens=itens, total=total, pagina=pagina, por_pagina=por_pagina, paginas=paginas)


@app.get("/clientes/opcoes", response_model=list[schemas.ClienteOpcao])
def opcoes_clientes(db: Session = Depends(get_db)):
    """Lista enxuta (para selects, como o do agendamento)."""
    return db.scalars(select(models.Cliente).order_by(models.Cliente.nome)).all()


@app.post("/clientes", response_model=schemas.ClienteOut, status_code=201)
def criar_cliente(dados: schemas.ClienteIn, db: Session = Depends(get_db)):
    cliente = models.Cliente(**dados.model_dump())
    db.add(cliente)
    db.commit()
    db.refresh(cliente)
    return cliente


@app.put("/clientes/{cliente_id}", response_model=schemas.ClienteOut)
def atualizar_cliente(cliente_id: int, dados: schemas.ClienteIn, db: Session = Depends(get_db)):
    cliente = get_or_404(db, models.Cliente, cliente_id)
    for campo, valor in dados.model_dump().items():
        setattr(cliente, campo, valor)
    db.commit()
    db.refresh(cliente)
    return cliente


@app.delete("/clientes/{cliente_id}", status_code=204)
def remover_cliente(cliente_id: int, db: Session = Depends(get_db)):
    db.delete(get_or_404(db, models.Cliente, cliente_id))
    db.commit()


# ======================= Tipos de estofado =======================
@app.get("/tipos-estofado", response_model=list[schemas.TipoOut])
def listar_tipos(busca: str | None = None, db: Session = Depends(get_db)):
    q = select(models.TipoEstofado).order_by(models.TipoEstofado.nome)
    if busca:
        q = q.where(models.TipoEstofado.nome.ilike(f"%{busca.strip()}%"))
    return db.scalars(q).all()


@app.post("/tipos-estofado", response_model=schemas.TipoOut, status_code=201)
def criar_tipo(dados: schemas.TipoIn, db: Session = Depends(get_db)):
    garantir_nome_unico(db, models.TipoEstofado, dados.nome)
    tipo = models.TipoEstofado(**dados.model_dump())
    db.add(tipo)
    db.commit()
    db.refresh(tipo)
    return tipo


@app.put("/tipos-estofado/{tipo_id}", response_model=schemas.TipoOut)
def atualizar_tipo(tipo_id: int, dados: schemas.TipoIn, db: Session = Depends(get_db)):
    tipo = get_or_404(db, models.TipoEstofado, tipo_id)
    garantir_nome_unico(db, models.TipoEstofado, dados.nome, ignorar_id=tipo_id)
    for campo, valor in dados.model_dump().items():
        setattr(tipo, campo, valor)
    db.commit()
    db.refresh(tipo)
    return tipo


@app.delete("/tipos-estofado/{tipo_id}", status_code=204)
def remover_tipo(tipo_id: int, db: Session = Depends(get_db)):
    tipo = get_or_404(db, models.TipoEstofado, tipo_id)
    usos = db.scalar(select(func.count()).select_from(models.Servico).where(models.Servico.tipo_id == tipo_id))
    if usos:
        raise HTTPException(409, f"Este tipo está em {usos} serviço(s) e não pode ser excluído.")
    db.delete(tipo)
    db.commit()


# ======================= Produtos =======================
@app.get("/produtos", response_model=list[schemas.ProdutoCadastroOut])
def listar_produtos(busca: str | None = None, db: Session = Depends(get_db)):
    q = select(models.Produto).order_by(models.Produto.nome)
    if busca:
        q = q.where(models.Produto.nome.ilike(f"%{busca.strip()}%"))
    return db.scalars(q).all()


@app.post("/produtos", response_model=schemas.ProdutoCadastroOut, status_code=201)
def criar_produto(dados: schemas.ProdutoCadastroIn, db: Session = Depends(get_db)):
    garantir_nome_unico(db, models.Produto, dados.nome)
    produto = models.Produto(**dados.model_dump())
    db.add(produto)
    db.commit()
    db.refresh(produto)
    return produto


@app.put("/produtos/{produto_id}", response_model=schemas.ProdutoCadastroOut)
def atualizar_produto(produto_id: int, dados: schemas.ProdutoCadastroIn, db: Session = Depends(get_db)):
    produto = get_or_404(db, models.Produto, produto_id)
    garantir_nome_unico(db, models.Produto, dados.nome, ignorar_id=produto_id)
    for campo, valor in dados.model_dump().items():
        setattr(produto, campo, valor)
    db.commit()
    db.refresh(produto)
    return produto


@app.delete("/produtos/{produto_id}", status_code=204)
def remover_produto(produto_id: int, db: Session = Depends(get_db)):
    produto = get_or_404(db, models.Produto, produto_id)
    usos = db.scalar(
        select(func.count()).select_from(models.ProdutoUsado).where(models.ProdutoUsado.produto_id == produto_id)
    )
    if usos:
        raise HTTPException(409, f"Este produto foi usado em {usos} diagnóstico(s) e não pode ser excluído.")
    db.delete(produto)
    db.commit()


# ======================= Serviços / Agenda =======================
def checar_conflitos(db: Session, inicio, fim, forcar: bool, ignorar_id: int | None = None):
    """Se já houver serviço (não cancelado) sobrepondo o horário, devolve 409 com a lista.

    Com `forcar=true` o agendamento é permitido mesmo assim (ex.: equipe com 2 técnicos).
    """
    if forcar:
        return
    q = (
        select(models.Servico)
        .where(models.Servico.status != "cancelado", models.Servico.inicio < fim, models.Servico.fim > inicio)
        .order_by(models.Servico.inicio)
    )
    if ignorar_id:
        q = q.where(models.Servico.id != ignorar_id)
    conflitos = db.scalars(q).all()
    if conflitos:
        raise HTTPException(
            409,
            detail={
                "tipo": "conflito",
                "mensagem": "Já existe serviço agendado nesse horário.",
                "conflitos": [
                    {
                        "id": s.id,
                        "cliente": s.cliente.nome,
                        "tipo_estofado": s.tipo.nome,
                        "inicio": s.inicio.isoformat(),
                        "fim": s.fim.isoformat(),
                    }
                    for s in conflitos
                ],
            },
        )


@app.get("/servicos", response_model=list[schemas.ServicoOut])
def listar_servicos(db: Session = Depends(get_db)):
    return db.scalars(select(models.Servico).order_by(models.Servico.inicio)).all()


@app.get("/servicos/{servico_id}", response_model=schemas.ServicoOut)
def obter_servico(servico_id: int, db: Session = Depends(get_db)):
    return get_or_404(db, models.Servico, servico_id)


@app.post("/servicos", response_model=schemas.ServicoOut, status_code=201)
def criar_servico(dados: schemas.ServicoIn, forcar: bool = False, db: Session = Depends(get_db)):
    if dados.fim <= dados.inicio:
        raise HTTPException(422, "O fim deve ser depois do início")
    get_or_404(db, models.Cliente, dados.cliente_id)
    get_or_404(db, models.TipoEstofado, dados.tipo_id)
    if dados.status != "cancelado":
        checar_conflitos(db, dados.inicio, dados.fim, forcar)
    servico = models.Servico(**dados.model_dump())
    db.add(servico)
    db.commit()
    db.refresh(servico)
    return servico


@app.put("/servicos/{servico_id}", response_model=schemas.ServicoOut)
def atualizar_servico(
    servico_id: int, dados: schemas.ServicoUpdate, forcar: bool = False, db: Session = Depends(get_db)
):
    servico = get_or_404(db, models.Servico, servico_id)
    campos = dados.model_dump(exclude_unset=True)
    for obrigatorio in ("cliente_id", "tipo_id", "inicio", "fim", "status"):
        if obrigatorio in campos and campos[obrigatorio] is None:
            del campos[obrigatorio]
    if "cliente_id" in campos:
        get_or_404(db, models.Cliente, campos["cliente_id"])
    if "tipo_id" in campos:
        get_or_404(db, models.TipoEstofado, campos["tipo_id"])

    status_anterior = servico.status
    horario_anterior = (servico.inicio, servico.fim)
    for campo, valor in campos.items():
        setattr(servico, campo, valor)
    if servico.fim <= servico.inicio:
        db.rollback()
        raise HTTPException(422, "O fim deve ser depois do início")

    # Só verifica conflito quando o horário muda ou o serviço volta de "cancelado".
    mudou_horario = (servico.inicio, servico.fim) != horario_anterior
    reativado = status_anterior == "cancelado" and servico.status != "cancelado"
    if servico.status != "cancelado" and (mudou_horario or reativado):
        try:
            checar_conflitos(db, servico.inicio, servico.fim, forcar, ignorar_id=servico.id)
        except HTTPException:
            db.rollback()
            raise

    db.commit()
    db.refresh(servico)
    return servico


@app.delete("/servicos/{servico_id}", status_code=204)
def remover_servico(servico_id: int, db: Session = Depends(get_db)):
    db.delete(get_or_404(db, models.Servico, servico_id))
    db.commit()


@app.put("/servicos/{servico_id}/diagnostico", response_model=schemas.ServicoOut)
def salvar_diagnostico(servico_id: int, dados: schemas.DiagnosticoIn, db: Session = Depends(get_db)):
    servico = get_or_404(db, models.Servico, servico_id)
    for p in dados.produtos:
        get_or_404(db, models.Produto, p.produto_id)
    diag = servico.diagnostico or models.Diagnostico(servico=servico, condicao_encontrada="", procedimento_realizado="")
    diag.condicao_encontrada = dados.condicao_encontrada
    diag.procedimento_realizado = dados.procedimento_realizado
    diag.observacoes = dados.observacoes
    diag.produtos = [models.ProdutoUsado(**p.model_dump()) for p in dados.produtos]
    db.add(diag)
    db.commit()
    db.refresh(servico)
    return servico


# ======================= Inteligência Artificial / Data Science =======================
@app.get("/ia/analise-agenda")
def analise_inteligente_agenda(db: Session = Depends(get_db)):
    """Dashboard analítico: extrai padrões temporais e operacionais da agenda."""
    servicos = db.scalars(select(models.Servico).order_by(models.Servico.inicio)).all()
    return analisar_servicos(servicos)
