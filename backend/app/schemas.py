from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

Status = Literal["agendado", "em_andamento", "concluido", "cancelado"]


def _sem_fuso(v: datetime | None) -> datetime | None:
    """O banco guarda o horário local (naive); descarta o fuso enviado pelo navegador."""
    return v.replace(tzinfo=None) if v is not None and v.tzinfo else v


# ---------- Clientes ----------
class ClienteIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nome: str = Field(min_length=1, max_length=120)
    telefone: str = Field(min_length=1, max_length=30)
    email: str | None = None
    endereco: str | None = None
    observacoes: str | None = None


class ClienteOut(ClienteIn):
    model_config = ConfigDict(from_attributes=True)
    id: int


class ClienteLista(ClienteOut):
    total_servicos: int = 0


class ClientePagina(BaseModel):
    itens: list[ClienteLista]
    total: int
    pagina: int
    por_pagina: int
    paginas: int


class ClienteOpcao(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    nome: str
    telefone: str


# ---------- Tipos de estofado ----------
class TipoIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nome: str = Field(min_length=1, max_length=60)
    descricao: str | None = Field(default=None, max_length=255)


class TipoOut(TipoIn):
    model_config = ConfigDict(from_attributes=True)
    id: int


# ---------- Produtos ----------
Unidade = Literal["ml", "L", "g", "kg", "un"]


class ProdutoCadastroIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nome: str = Field(min_length=1, max_length=120)
    unidade_padrao: Unidade = "ml"
    descricao: str | None = Field(default=None, max_length=255)


class ProdutoCadastroOut(ProdutoCadastroIn):
    model_config = ConfigDict(from_attributes=True)
    id: int


# ---------- Diagnóstico ----------
class ProdutoUsadoIn(BaseModel):
    produto_id: int
    quantidade: float = Field(ge=0)
    unidade: Unidade = "ml"


class ProdutoUsadoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    produto_id: int
    nome: str
    quantidade: float
    unidade: str


class DiagnosticoIn(BaseModel):
    condicao_encontrada: str
    procedimento_realizado: str
    observacoes: str | None = None
    produtos: list[ProdutoUsadoIn] = []


class DiagnosticoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    condicao_encontrada: str
    procedimento_realizado: str
    observacoes: str | None
    produtos: list[ProdutoUsadoOut]


# ---------- Serviços ----------
class ServicoIn(BaseModel):
    cliente_id: int
    tipo_id: int
    descricao: str | None = None
    inicio: datetime
    fim: datetime
    status: Status = "agendado"
    valor: float | None = None

    _fuso = field_validator("inicio", "fim")(_sem_fuso)


class ServicoUpdate(BaseModel):
    cliente_id: int | None = None
    tipo_id: int | None = None
    descricao: str | None = None
    inicio: datetime | None = None
    fim: datetime | None = None
    status: Status | None = None
    valor: float | None = None

    _fuso = field_validator("inicio", "fim")(_sem_fuso)


class ServicoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    tipo_id: int
    tipo_estofado: str
    descricao: str | None
    inicio: datetime
    fim: datetime
    status: str
    valor: float | None
    cliente: ClienteOut
    diagnostico: DiagnosticoOut | None
