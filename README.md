# Estofados Clean

Sistema web para organizar os serviços de limpeza e higienização de estofados. A aplicação reúne agenda, cadastro de clientes, tipos de estofado, produtos e registro do diagnóstico de cada atendimento.

**Tecnologias:** FastAPI, SQLAlchemy e MySQL no backend; React e Vite no frontend.

## Como executar

> Instruções para Windows 10/11. Antes de começar, instale **Python 3.11 ou superior**, **Node.js LTS** e **Docker Desktop**. Abra o Docker Desktop e aguarde ficar em execução.

### Passo 1 — abrir o projeto

Extraia o ZIP e abra a pasta `estofados-clean` no VS Code. Os comandos abaixo devem ser executados no terminal do VS Code, nessa pasta principal.

### Passo 2 — configurar e iniciar o MySQL

Crie o arquivo `.env` na pasta principal copiando `.env.example`. No PowerShell:

```powershell
Copy-Item .env.example .env
```

Abra `.env` e defina valores para `MYSQL_ROOT_PASSWORD` e `MYSQL_PASSWORD` (não deixe vazios). Mantenha `MYSQL_DATABASE=estofados_clean` e `MYSQL_USER=estofados`, se desejar usar os valores padrão. Depois inicie o banco:

```powershell
docker compose up -d
```

### Passo 3 — configurar e iniciar o backend

Abra um segundo terminal na pasta principal e execute:

```powershell
Copy-Item backend/.env.example backend/.env
```

Edite `backend/.env` e coloque a mesma senha definida em `MYSQL_PASSWORD` na URL `DATABASE_URL`. Exemplo, se a senha escolhida foi `minhasenha`:

```env
DATABASE_URL=mysql+pymysql://estofados:minhasenha@localhost:3306/estofados_clean?charset=utf8mb4
```

Em seguida, execute:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
py -m uvicorn app.main:app --reload
```

Se o PowerShell bloquear a ativação do ambiente virtual, execute `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` no mesmo terminal e tente ativar novamente. A API ficará em `http://localhost:8000` e a documentação em `http://localhost:8000/docs`. Na primeira inicialização, o backend prepara as tabelas e os tipos padrão do banco.

### Passo 4 — iniciar o frontend

Abra um terceiro terminal na pasta principal do projeto e execute:

```powershell
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173` no navegador. **Deixe os terminais do backend e do frontend abertos** enquanto utilizar o sistema.

### Encerrar

Nos terminais do frontend e do backend, pressione `Ctrl + C`. Para parar o banco sem apagar os dados, volte à pasta principal e execute `docker compose stop`. Para iniciá-lo novamente, use `docker compose start`.

### Observação sobre o banco

O Docker mantém os dados no volume `mysql_data`. Não execute `docker compose down -v` se quiser preservar os cadastros, pois esse comando remove o volume do banco.

### 1. Banco de dados

Com Docker:

```bash
cp .env.example .env
# Edite o arquivo .env e informe as senhas locais.
docker compose up -d
```

Se preferir usar uma instalação local do MySQL, crie o banco `estofados_clean` e configure a variável `DATABASE_URL` no arquivo `backend/.env`.

### 2. Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload
```

A API ficará disponível em `http://localhost:8000`. A documentação interativa pode ser acessada em `http://localhost:8000/docs`.

### 3. Frontend

Em outro terminal, na pasta do projeto:

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173`.

## Funcionalidades principais

- **Agenda:** visualização por mês, semana e dia; cadastro e alteração de serviços; aviso de conflito de horário.
- **Clientes:** cadastro, pesquisa e paginação.
- **Tipos de estofado e produtos:** operações de cadastro, edição e exclusão, respeitando os vínculos já utilizados.
- **Diagnóstico:** registro do serviço realizado e dos produtos utilizados.
- **Análise IA:** consulta de indicadores calculados a partir dos serviços registrados na agenda.

## Atualização de instalações existentes

O backend possui uma rotina de migração em `backend/app/migracao.py`. Antes de atualizar uma base já utilizada, faça uma cópia de segurança. Exemplo:

```bash
mysqldump estofados_clean > backup.sql
```

A migração reorganiza os tipos de estofado e os produtos usados nos diagnósticos. Em caso de dúvida, teste primeiro em uma cópia do banco.

---

# Etapa de Inteligência Artificial

## 1. Recurso incluído e localização

Foi acrescentada a página **Análise IA**, acessível pela navegação do sistema. Ela reúne informações da agenda em indicadores e distribuições para facilitar a consulta do histórico de atendimentos.

## 2. Integrantes

Preencher antes da entrega:

| Integrante | Usuário GitHub |
|---|---|
| Eduardo Alencar | preencher |
| Gabriel Fortes | preencher |
| Leonardo Marques | preencher |
| Marcos Antonio | preencher |
| José Kalio | preencher |
| Miguel Gomes | preencher |

## 3. Problema identificado

Os dados de data, horário, duração, situação e tipo de estofado já são registrados durante o uso do sistema. Consultar esses dados serviço por serviço, porém, dificulta perceber quais períodos concentram atendimentos e quais categorias aparecem com maior frequência.

## 4. Objetivo

Organizar os registros da agenda em informações resumidas que auxiliem o responsável pela operação a acompanhar o histórico e planejar a rotina. Os indicadores servem como apoio; não substituem a avaliação do gestor.

## 5. Eixo escolhido

**Data Science**, com análise exploratória de dados e estatística descritiva. O módulo não treina um modelo preditivo nem classifica novos registros.

## 6. Tecnologias utilizadas

- Python;
- FastAPI;
- SQLAlchemy;
- `collections.Counter`, para contagem de frequências;
- `statistics`, para média e mediana;
- React, para apresentação dos resultados.

## 7. Integração com o sistema

```text
MySQL
  ↓
SQLAlchemy
  ↓
FastAPI — GET /ia/analise-agenda
  ↓
backend/app/ia_analise.py
  ↓
Resposta JSON
  ↓
React — AnaliseIA.jsx
```

O frontend solicita os dados à API. O backend consulta os registros e executa os cálculos antes de devolver os resultados. A interface não acessa o banco diretamente.

## 8. Funcionamento

O módulo consulta os serviços cadastrados e desconsidera aqueles com situação cancelada. Em seguida, agrupa os registros por dia da semana, hora de início, tipo de estofado e mês. Também calcula a quantidade de serviços por situação, a taxa de conclusão e a duração média e mediana.

A análise é realizada quando o usuário abre ou atualiza a página. Assim, os novos registros passam a aparecer nos indicadores sem uma etapa separada de treinamento.

## 9. Dados utilizados

A fonte é o banco de dados do próprio Estofados Clean, a partir dos registros de serviços e do relacionamento com os tipos de estofado. Não foi incorporada uma base pública ou de terceiros.

O módulo não utiliza nome, telefone, e-mail ou endereço dos clientes. A resposta da rota contém somente contagens, categorias e indicadores agregados. A quantidade efetivamente analisada depende dos dados existentes no banco no momento da consulta.

Os testes automatizados utilizam objetos sintéticos criados no próprio código de teste. Eles servem para conferir os cálculos e não devem ser apresentados como dados reais da operação.

## 10. Técnica adotada

A análise exploratória foi escolhida porque a necessidade inicial é compreender os registros disponíveis. As frequências mostram a distribuição dos atendimentos; a média e a mediana resumem a duração dos serviços. A mediana complementa a média por sofrer menor influência de durações muito altas ou muito baixas.

Uma previsão de demanda ou um agrupamento de clientes exigiria outras variáveis, histórico suficiente e uma etapa própria de avaliação. Por esse motivo, essas alternativas não fazem parte desta versão.

## 11. Resultados e avaliação

Os resultados são calculados com os dados presentes no banco e exibidos na página Análise IA. A tela apresenta o total analisado, a taxa de conclusão, a duração média e mediana e as distribuições por dia, hora, tipo e mês.

Para verificar a implementação, foram criados testes unitários para três situações: ausência de registros, exclusão de serviços cancelados com cálculo dos indicadores e identificação das frequências por dia e horário.

Execute os testes a partir da pasta `backend`:

```bash
python -m unittest discover -s tests -v
```

Na execução registrada durante o desenvolvimento, os três testes foram aprovados. Isso verifica os cálculos previstos nos casos testados, mas não substitui a conferência dos indicadores com a base real da aplicação.

## 12. Limitações

A análise descreve os registros existentes e não prevê o volume futuro de serviços. Os resultados dependem da atualização correta dos horários, das situações e dos tipos de estofado. Uma base pequena ou concentrada em poucos períodos pode não representar a rotina completa.

A primeira versão também não possui filtro por intervalo de datas. Uma categoria mais frequente indica apenas maior ocorrência no histórico consultado; não demonstra a causa dessa ocorrência nem garante que ela se repetirá.

## 13. Instalação e execução do recurso

Não há instalação adicional específica para a análise. Siga as etapas de banco, backend e frontend descritas no início deste README. Com os dois serviços ativos, acesse `http://localhost:5173` e abra **Análise IA** na navegação.

A rota pode ser consultada pela documentação do FastAPI em `http://localhost:8000/docs`.

## 14. Aplicação publicada

Não há endereço de aplicação publicada informado nesta versão. O sistema pode ser executado localmente conforme as instruções acima.

## 15. Capturas de tela

Adicionar nesta seção capturas feitas com a aplicação em execução, incluindo:
- a página Análise IA com dados carregados;
- os indicadores e as distribuições apresentados;
- a mensagem exibida quando não há registros ou quando ocorre falha na consulta.

As imagens devem ser salvas em `docs/imagens/` e inseridas aqui antes da entrega.

## Declaração de uso de IA generativa

O ChatGPT foi utilizado como apoio na organização da documentação e na elaboração de sugestões para o módulo e seus testes. O conteúdo e o código devem ser revisados pela equipe. A validação registrada nesta versão compreende os três testes unitários descritos acima; a equipe deve também executar o sistema completo e conferir a integração com o banco de dados antes da entrega.
