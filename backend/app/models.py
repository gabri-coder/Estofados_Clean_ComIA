from datetime import datetime

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Cliente(Base):
    __tablename__ = "clientes"
    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(120))
    telefone: Mapped[str] = mapped_column(String(30))
    email: Mapped[str | None] = mapped_column(String(120), default=None)
    endereco: Mapped[str | None] = mapped_column(String(255), default=None)
    observacoes: Mapped[str | None] = mapped_column(Text, default=None)
    servicos: Mapped[list["Servico"]] = relationship(back_populates="cliente", cascade="all, delete-orphan")


class TipoEstofado(Base):
    """Cadastro dos tipos de estofado (sofá, colchão, poltrona...)."""

    __tablename__ = "tipos_estofado"
    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(60), unique=True)
    descricao: Mapped[str | None] = mapped_column(String(255), default=None)
    servicos: Mapped[list["Servico"]] = relationship(back_populates="tipo")


class Produto(Base):
    """Cadastro dos produtos de limpeza usados nos serviços."""

    __tablename__ = "produtos"
    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(120), unique=True)
    unidade_padrao: Mapped[str] = mapped_column(String(20), default="ml")
    descricao: Mapped[str | None] = mapped_column(String(255), default=None)
    usos: Mapped[list["ProdutoUsado"]] = relationship(back_populates="produto")


class Servico(Base):
    __tablename__ = "servicos"
    id: Mapped[int] = mapped_column(primary_key=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("clientes.id"))
    tipo_id: Mapped[int] = mapped_column(ForeignKey("tipos_estofado.id"))
    descricao: Mapped[str | None] = mapped_column(Text, default=None)
    inicio: Mapped[datetime]
    fim: Mapped[datetime]
    status: Mapped[str] = mapped_column(String(20), default="agendado")
    valor: Mapped[float | None] = mapped_column(default=None)
    cliente: Mapped[Cliente] = relationship(back_populates="servicos")
    tipo: Mapped[TipoEstofado] = relationship(back_populates="servicos")
    diagnostico: Mapped["Diagnostico | None"] = relationship(
        back_populates="servico", uselist=False, cascade="all, delete-orphan"
    )

    @property
    def tipo_estofado(self) -> str:
        return self.tipo.nome


class Diagnostico(Base):
    __tablename__ = "diagnosticos"
    id: Mapped[int] = mapped_column(primary_key=True)
    servico_id: Mapped[int] = mapped_column(ForeignKey("servicos.id"), unique=True)
    condicao_encontrada: Mapped[str] = mapped_column(Text)
    procedimento_realizado: Mapped[str] = mapped_column(Text)
    observacoes: Mapped[str | None] = mapped_column(Text, default=None)
    servico: Mapped[Servico] = relationship(back_populates="diagnostico")
    produtos: Mapped[list["ProdutoUsado"]] = relationship(
        back_populates="diagnostico", cascade="all, delete-orphan"
    )


class ProdutoUsado(Base):
    __tablename__ = "produtos_usados"
    id: Mapped[int] = mapped_column(primary_key=True)
    diagnostico_id: Mapped[int] = mapped_column(ForeignKey("diagnosticos.id"))
    produto_id: Mapped[int] = mapped_column(ForeignKey("produtos.id"))
    quantidade: Mapped[float]
    unidade: Mapped[str] = mapped_column(String(20), default="ml")
    diagnostico: Mapped[Diagnostico] = relationship(back_populates="produtos")
    produto: Mapped[Produto] = relationship(back_populates="usos")

    @property
    def nome(self) -> str:
        return self.produto.nome
