import CadastroCrud from "../components/CadastroCrud";

export default function Produtos() {
  return (
    <CadastroCrud
      titulo="Produtos"
      descricao="Produtos de limpeza disponíveis para registrar nos diagnósticos dos serviços."
      endpoint="/produtos"
      singular="produto"
      campos={[
        { chave: "nome", rotulo: "Nome", obrigatorio: true, placeholder: "Ex.: Detergente neutro" },
        { chave: "unidade_padrao", rotulo: "Unidade padrão", tipo: "select", opcoes: ["ml", "L", "g", "kg", "un"], padrao: "ml", obrigatorio: true },
        { chave: "descricao", rotulo: "Descrição", placeholder: "Opcional" },
      ]}
      colunas={[
        { chave: "nome", rotulo: "Nome" },
        { chave: "unidade_padrao", rotulo: "Unidade" },
        { chave: "descricao", rotulo: "Descrição" },
      ]}
      textoVazio="Nenhum produto cadastrado ainda."
    />
  );
}
