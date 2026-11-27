import CadastroCrud from "../components/CadastroCrud";

export default function Tipos() {
  return (
    <CadastroCrud
      titulo="Tipos de estofado"
      descricao="Os tipos cadastrados aparecem na hora de agendar um serviço."
      endpoint="/tipos-estofado"
      singular="tipo"
      campos={[
        { chave: "nome", rotulo: "Nome", obrigatorio: true, placeholder: "Ex.: Sofá retrátil" },
        { chave: "descricao", rotulo: "Descrição", placeholder: "Opcional" },
      ]}
      colunas={[
        { chave: "nome", rotulo: "Nome" },
        { chave: "descricao", rotulo: "Descrição" },
      ]}
      textoVazio="Nenhum tipo de estofado cadastrado ainda."
    />
  );
}
