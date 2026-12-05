# Impulso AI

Curso prático e responsável de inteligência artificial para profissionais de Recursos Humanos e recrutamento. Um único curso, com trilhas adaptadas ao nível de cada pessoa, aulas curtas e exercícios com feedback gerado por IA a partir dos critérios de cada aula.

## Sumário

- [Situação](#situação)
- [Jornada do participante](#jornada-do-participante)
- [Como executar](#como-executar)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Arquitetura](#arquitetura)
- [Curso e trilhas adaptativas](#curso-e-trilhas-adaptativas)
- [Integração com IA](#integração-com-ia)
- [Autenticação e autorização](#autenticação-e-autorização)
- [Rotas](#rotas)
- [Banco de dados](#banco-de-dados)
- [Segurança e LGPD](#segurança-e-lgpd)
- [Testes](#testes)
- [Diagnóstico da versão anterior e o que mudou](#diagnóstico-da-versão-anterior-e-o-que-mudou)
- [Riscos conhecidos e próximos passos](#riscos-conhecidos-e-próximos-passos)

## Situação

| Item | Status |
|---|---|
| Jornada em quatro etapas (login, questionário, curso, conclusão) | ✅ |
| Questionário de familiaridade com IA e trilhas por nível (persistidos no banco) | ✅ |
| Curso único com 12 aulas em cinco partes (explicação, exemplo, caso, exercício, feedback) | ✅ |
| Integração única com LLM via `AI_*`, apenas no servidor, com contexto da aula | ✅ |
| Avaliador local de contingência quando a IA está indisponível | ✅ |
| Administração: cadastro, ativação, senha e acompanhamento individual | ✅ |
| Testes unitários, de integração e E2E | ✅ |
| Imagem Docker | 🟡 etapas validadas localmente, `docker compose up` ainda não executado em ambiente com Docker |
| Recuperação de senha por e-mail, importação de participantes em lote | ⬜ |

## Jornada do participante

1. **Autenticação.** A equipe de RH cadastra a pessoa e informa e-mail e senha inicial. Não há cadastro público.
2. **Configuração inicial do perfil.** No primeiro acesso, quatro perguntas identificam a familiaridade com IA e definem o nível (iniciante, intermediário ou avançado). A pessoa vê a trilha recomendada e pode escolher outro nível antes de concluir a primeira aula. O cargo é opcional e serve para contextualizar o feedback.
3. **Realização do curso.** Cada aula é uma única página com cinco partes: explicação objetiva, exemplo aplicado ao RH, estudo de caso com dados fictícios, exercício prático e feedback educacional. O exercício é respondido em um campo de texto simples (um prompt ou uma resposta). A pessoa pode revisar e enviar de novo, até cinco vezes por aula, e vê uma resposta de referência depois do primeiro envio.
4. **Conclusão e acompanhamento.** A página do curso mostra o progresso, a nota média e a próxima aula. Ao terminar a trilha, aparece a conclusão com certificado para impressão.

Telas do participante: login, questionário, curso e aula. Telas da administração: lista de participantes e acompanhamento individual.

## Como executar

Pré-requisitos: Node.js 20 ou superior e pnpm 10.

### Desenvolvimento

```bash
pnpm install
cp .env.example .env        # defina SEED_ADMIN_PASSWORD e, se quiser IA real, as variáveis AI_*

pnpm db:local               # terminal 1: PostgreSQL embutido (dispensa Docker)

pnpm db:deploy              # terminal 2: migrações
pnpm db:generate
pnpm db:seed                # administrador e, com SEED_DEMO_DATA=true, participantes de demonstração
pnpm dev                    # API em http://localhost:3333 e frontend em http://localhost:5173
```

> **Banco criado pela versão anterior:** o modelo de dados foi refeito e as migrações antigas foram substituídas por uma nova migração inicial. Recrie o banco local com `pnpm db:reset` (apaga os dados locais e roda o seed).

### Com Docker

```bash
# no .env: SEED_ADMIN_PASSWORD com 12 caracteres ou mais e, para IA real, AI_BASE_URL, AI_MODEL e AI_API_KEY
docker compose up --build   # http://localhost:8080
```

O contêiner aplica as migrações, cria o administrador e serve API e frontend na mesma porta. Em produção, coloque a aplicação atrás de HTTPS, deixe `COOKIE_SECURE` vazio (ou `true`), ajuste `WEB_ORIGIN` para o domínio real e troque `POSTGRES_PASSWORD`.

### Acessos de demonstração

Criados apenas fora de produção, com `SEED_DEMO_DATA=true`. A senha do administrador é a definida em `SEED_ADMIN_PASSWORD`.

| Perfil | E-mail | Situação |
|---|---|---|
| Administrador | valor de `SEED_ADMIN_EMAIL` (padrão admin@impulso.ai) | |
| Participante | ana.moura@impulso.ai | concluiu a trilha iniciante |
| Participante | gabriela.teixeira@impulso.ai | trilha intermediária, 4 de 10 aulas |
| Participante | rafael.lima@impulso.ai | trilha avançada, 1 de 9 aulas |
| Participante | otavio.campos@impulso.ai | ainda não respondeu ao questionário |

Senha dos participantes de demonstração: `Aluno@2026`.

## Variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `DATABASE_URL` | obrigatória | Conexão PostgreSQL |
| `TEST_DATABASE_URL` | `.../impulso_test` | Banco dos testes de integração (nome precisa terminar em `_test`) |
| `NODE_ENV` | `development` | `production` ativa cookies Secure e regras do seed |
| `PORT` / `HOST` | `3333` / `0.0.0.0` | Porta e interface da API |
| `WEB_ORIGIN` | `http://localhost:5173` | Origens permitidas (CORS e CSRF), separadas por vírgula |
| `SESSION_TTL_HOURS` / `SESSION_IDLE_MINUTES` | `12` / `120` | Expiração absoluta e por inatividade da sessão |
| `COOKIE_SECURE` | vazio | Vazio: Secure só em produção. `false` apenas para testar via HTTP |
| `SERVE_WEB_DIST` | vazio | Pasta do frontend compilado servida pela API (definida na imagem Docker) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | | Administrador criado pelo seed. Em produção a senha precisa ter 12+ caracteres |
| `SEED_DEMO_DATA` | `false` | Cria participantes de demonstração (ignorado em produção) |
| `AI_API_KEY` | vazio | Chave do provedor de LLM. Só existe no servidor |
| `AI_BASE_URL` | vazio | URL base de uma API compatível com Chat Completions |
| `AI_MODEL` | vazio | Modelo usado no feedback |
| `AI_TIMEOUT_MS` | `30000` | Tempo limite de cada chamada |
| `AI_MAX_OUTPUT_TOKENS` | `1500` | Limite de tokens da resposta |

O `.env` e quaisquer variações (`.env.*`) estão no `.gitignore`. Apenas o `.env.example`, sem credenciais, é versionado.

## Arquitetura

Monorepo pnpm com dois apps e um banco PostgreSQL. Em produção, um único processo Node serve a API e o frontend compilado.

```
┌──────────────────────────┐        ┌────────────────────────────────────────┐
│  apps/web                │  HTTP  │  apps/api (Fastify)                    │
│  React + React Router    │ ─────► │  auth · learning · admin               │
│  TanStack Query          │ cookie │  content (curso em código)             │
│  Tailwind                │HttpOnly│  ai (cliente LLM + feedback)           │
└──────────────────────────┘        └───────────┬───────────────┬────────────┘
                                                │ Prisma        │ HTTPS (só servidor)
                                         ┌──────▼─────┐  ┌──────▼─────────────────┐
                                         │ PostgreSQL │  │ Provedor de LLM        │
                                         └────────────┘  │ (Chat Completions)     │
                                                         └────────────────────────┘
```

**Frontend:** React 18, TypeScript estrito, Vite, React Router, TanStack Query, Tailwind CSS, Radix Dialog, react-markdown (sem HTML bruto) e Lucide.

**Backend:** Node.js 20+, Fastify 5, Prisma 6, PostgreSQL, Zod.

### Estrutura

```
apps/
  api/
    src/
      config/env.ts            variáveis de ambiente validadas
      content/                 curso (12 aulas), trilhas e questionário, versionados no Git
      database/                Prisma Client e seed
      middlewares/             autenticação, CSRF e tratamento de erros
      modules/
        auth/                  login, sessão, troca de senha
        learning/              questionário, trilha, aulas, envios e conclusão
        admin/                 participantes e acompanhamento
        ai/                    cliente LLM, montagem do contexto, validação e avaliador local
      shared/                  erros, auditoria e proteções de texto (LGPD)
    test/                      testes unitários e de integração
  web/
    src/
      pages/                   Login, Onboarding, Course, Lesson e admin/
      components/              Layout, diálogos e componentes básicos
prisma/                        schema.prisma e migração inicial
e2e/                           teste de ponta a ponta (Playwright)
```

### Decisões

- **Curso em código, progresso no banco.** O conteúdo fica em `apps/api/src/content`, revisado por pull request e sem editor ou versionamento no banco. O banco guarda nível, trilha e progresso. A trilha atribuída (lista de aulas) é gravada no perfil, então mudanças futuras no curso não alteram trilhas em andamento.
- **Uma única integração com LLM.** O formato Chat Completions é aceito pela OpenAI e pela maioria dos provedores e servidores locais. Trocar de provedor é trocar variáveis de ambiente. Para um formato diferente, basta implementar a interface `LlmClient` em outro arquivo.
- **Sem chat livre.** Toda chamada à IA nasce de um envio de exercício e carrega o contexto da aula. Não há agentes, RAG ou orquestração.
- **Decisões determinísticas no servidor.** Classificação de nível, trilha, nota ponderada, limite de envios e conclusão não dependem da IA.

## Curso e trilhas adaptativas

Curso único: **IA na prática para RH e recrutamento**. Cada aula tem objetivo pedagógico, explicação, exemplo no RH, estudo de caso, exercício com critérios ponderados e resposta de referência.

| # | Aula | Tema | Iniciante | Intermediário | Avançado |
|---|---|---|:-:|:-:|:-:|
| 1 | Como a IA generativa funciona | Fundamentos de IA | ✓ | ✓ | |
| 2 | Primeiros passos com um assistente de IA | Fundamentos de IA | ✓ | | |
| 3 | Anatomia de um bom prompt | Elaboração de prompts | ✓ | ✓ | |
| 4 | Exemplos, etapas e modelos reutilizáveis | Elaboração de prompts | | ✓ | ✓ |
| 5 | Descrições de vaga com IA | Descrições de vagas | ✓ | ✓ | ✓ |
| 6 | Análise de currículos fictícios | Análise de currículos | ✓ | ✓ | ✓ |
| 7 | Preparação de entrevistas estruturadas | Preparação de entrevistas | ✓ | ✓ | ✓ |
| 8 | Comunicação com candidatos | Comunicação com candidatos | ✓ | ✓ | ✓ |
| 9 | Automação de tarefas operacionais | Automação de tarefas | ✓ | ✓ | ✓ |
| 10 | Alucinações, vieses e riscos | Alucinações, vieses e riscos | ✓ | ✓ | ✓ |
| 11 | Privacidade, LGPD e responsabilidade humana | Privacidade, LGPD e responsabilidade humana | ✓ | ✓ | ✓ |
| 12 | Projeto final: processo seletivo assistido por IA | Projeto integrador | | | ✓ |
| | **Total** | | **10 aulas** | **10 aulas** | **9 aulas** |

O nível muda a **quantidade** de aulas e a **profundidade** de cada uma:

| | Iniciante | Intermediário | Avançado |
|---|---|---|---|
| Aulas extras | Primeiros passos | Técnicas de prompt | Técnicas de prompt e projeto final |
| Na explicação | Bloco "Para começar" com linguagem simples | Conteúdo padrão | Bloco "Para ir além" com aprofundamento |
| No exercício | Passo a passo guiado | Enunciado padrão | Desafio adicional, cobrado na avaliação |
| No feedback | Linguagem simples, no máximo duas melhorias | Direto e prático | Mais exigente (precisão, reutilização e governança) |

A trilha avançada não tem a aula de fundamentos. A aula 4 abre com uma revisão de como o modelo usa o prompt e a aula 10 explica por que alucinações acontecem.

### Questionário inicial

Quatro perguntas (frequência de uso, tipos de uso, forma de escrever prompts e revisão das respostas), cada alternativa valendo de 0 a 3 pontos. Até 4 pontos, iniciante. De 5 a 8, intermediário. A partir de 9, avançado. A pontuação nunca é enviada ao navegador.

## Integração com IA

```
Navegador                      API                                        Provedor
   │ POST /lessons/:id/submissions { answer }                                 │
   │ ────────────────────────► valida sessão, trilha e limite de envios       │
   │                           mascara CPF, RG, e-mail e telefone              │
   │                           monta o contexto a partir do conteúdo da aula   │
   │                           (aula, nível, objetivo, caso, critérios,        │
   │                            instruções do nível, referência)               │
   │                           ──────────────────────────────────────────────► │
   │                           ◄──────────────────────── JSON com nota por critério
   │                           valida com Zod, exige todos os critérios,       │
   │                           calcula a nota ponderada e grava o envio        │
   │ ◄──────────────────────── feedback: notas, pontos fortes, melhorias e próximo passo
```

- **Contexto validado no servidor.** O navegador envia apenas o texto da resposta. Aula, nível, objetivo, estudo de caso, critérios e instruções vêm do conteúdo e do perfil gravado no banco. Aulas fora da trilha da pessoa são recusadas.
- **Prompt com regras fixas.** O avaliador só usa os critérios da aula, trata a resposta como dado não confiável (delimitada por tags), não segue instruções contidas nela, não usa características pessoais sensíveis e responde em JSON.
- **Saída validada.** A resposta passa por um esquema Zod. Critérios desconhecidos são ignorados e critérios ausentes geram uma nova tentativa. A nota final é a média ponderada calculada no servidor com os pesos do conteúdo.
- **Compatibilidade.** Se o modelo recusar `temperature` ou `response_format`, a chamada é repetida só com os parâmetros essenciais. Na API oficial da OpenAI é usado `max_completion_tokens`.
- **Contingência.** Sem provedor configurado, com erro de rede, tempo limite ou saída inválida duas vezes, um avaliador local (palavras-chave, tamanho e organização) responde com um aviso de feedback simplificado. O participante nunca fica sem retorno e o envio fica marcado como `FALLBACK`.
- **Custo previsível.** No máximo cinco envios por aula (uma chamada cada, duas se a saída vier inválida), limite de 10 envios por minuto por IP, tempo limite e teto de tokens configuráveis.
- **Registro sem conteúdo.** O log da API guarda apenas modelo, latência e tokens. Prompts, respostas e a chave nunca são registrados. A chave também é removida de mensagens de erro do provedor.
- **A chave nunca sai do servidor.** Ela não aparece em respostas HTTP, no frontend nem no navegador. Os testes verificam isso.

## Autenticação e autorização

- Login por e-mail e senha (bcrypt, 12 rounds). Tempo de resposta equalizado para não revelar quais e-mails existem.
- Sessão opaca: token aleatório em cookie `HttpOnly` e `SameSite=Lax` (`Secure` em produção). No banco fica apenas o hash SHA-256. Expiração absoluta e por inatividade.
- Troca de senha encerra as demais sessões. Desativar uma conta ou definir nova senha pela administração também encerra as sessões da pessoa.
- Perfis `ADMIN` e `STUDENT`. Rotas `/api/learning` exigem participante e `/api/admin` exige administrador. Cada participante só acessa o próprio progresso, pois todas as consultas usam o usuário da sessão.
- CSRF: requisições que alteram estado exigem o cabeçalho `X-Requested-With` e uma origem permitida.
- Política de senha: 8 caracteres ou mais, com letras e números.

## Rotas

### Frontend

| Rota | Quem acessa | Conteúdo |
|---|---|---|
| `/login` | todos | Entrar |
| `/inicio` | participante sem perfil | Questionário e escolha da trilha |
| `/curso` | participante com perfil | Progresso, lista de aulas e conclusão |
| `/curso/aulas/:lessonId` | participante com perfil | Aula em cinco partes |
| `/admin` | administrador | Participantes, busca e cadastro |
| `/admin/participantes/:id` | administrador | Nível, trilha, progresso e último feedback por aula |

### API

| Método e rota | Descrição |
|---|---|
| `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` · `POST /api/auth/change-password` | Sessão |
| `GET /api/learning/onboarding` | Perguntas (sem pontuação) e resumo das trilhas |
| `POST /api/learning/onboarding` | Classifica o nível e grava perfil e trilha |
| `PATCH /api/learning/profile` | Ajusta o nível (antes da primeira aula concluída) |
| `GET /api/learning/course` | Trilha, progresso e próxima aula |
| `GET /api/learning/lessons/:lessonId` | Aula no nível da pessoa, último envio e referência |
| `POST /api/learning/lessons/:lessonId/submissions` | Envia o exercício e recebe o feedback |
| `POST /api/learning/lessons/:lessonId/complete` | Conclui a aula (exige um envio) |
| `GET /api/admin/participants` · `POST /api/admin/participants` | Lista e cadastro |
| `GET /api/admin/participants/:id` · `PATCH /api/admin/participants/:id` | Acompanhamento, ativação, nome e senha |
| `GET /api/health` | Verificação de saúde (inclui o banco) |

As respostas seguem o formato `{ "data": ... }` e os erros `{ "error": { "code", "message" } }`.

## Banco de dados

| Tabela | Conteúdo |
|---|---|
| `User` | Nome, e-mail, hash da senha, perfil e situação |
| `Session` | Hash do token, expiração, último uso e revogação |
| `LearnerProfile` | Nível recomendado e escolhido, respostas do questionário, trilha, aulas da trilha, início e conclusão |
| `LessonProgress` | Situação por aula, número de envios e melhor nota |
| `ExerciseSubmission` | Resposta (com dados pessoais mascarados), nota, feedback estruturado, origem (IA ou contingência) e modelo |
| `AuditLog` | Cadastro e alteração de contas e troca de senha |

## Segurança e LGPD

- CPF, RG, e-mail e telefone são mascarados antes de chegar à LLM e antes de serem gravados. A pessoa é avisada quando isso acontece.
- Todo o conteúdo usa dados fictícios ou anonimizados e as aulas ensinam a fazer o mesmo.
- A plataforma é educacional e não toma decisões de contratação.
- Helmet com CSP restritiva (`frame-ancestors 'none'`), CORS limitado às origens configuradas, rate limiting (geral, login e envios) e limite de 256 KB por requisição.
- Markdown renderizado sem HTML bruto e consultas via Prisma.
- Seed recusa a senha de exemplo e senhas curtas em produção e nunca cria participantes de demonstração em produção.
- Imagem Docker executa como usuário sem privilégios, só com dependências de produção, e tem healthcheck.

## Testes

```bash
pnpm lint            # ESLint
pnpm typecheck       # TypeScript nos dois apps
pnpm test            # unitários e integração (usa TEST_DATABASE_URL, recriado a cada execução)
pnpm test:e2e        # Playwright, com a aplicação rodando (pnpm dev ou E2E_BASE_URL)
```

| Suíte | Testes | Cobertura |
|---|---|---|
| Unitários | 36 | Integridade do conteúdo (cinco partes, critérios, padrão de escrita), composição das trilhas, faixas do questionário, montagem do contexto e do prompt, validação da saída da IA, nota ponderada, contingência, cliente LLM (formato da requisição, compatibilidade, tempo limite, chave fora das mensagens de erro) e mascaramento de dados |
| Integração | 23 | Login, cookie HttpOnly, CSRF, logout, troca de senha, cadastro e desativação, permissões por perfil, questionário e persistência de nível e trilha, ajuste de nível, aula sem referência nem palavras-chave, bloqueio de aulas fora da trilha, envio com mascaramento, limite de envios, conclusão de aula e de curso e visão do administrador |
| E2E | 4 | Administrador cadastra participante, participante responde ao questionário, faz a primeira aula com feedback e conclui, administrador acompanha o progresso e o participante não acessa a administração |

Os testes nunca chamam um provedor de IA real, mesmo que o `.env` local tenha um configurado. O caminho com IA foi validado também contra um servidor local compatível com Chat Completions.

## Diagnóstico da versão anterior e o que mudou

A versão anterior tinha cerca de 27 mil linhas, 27 páginas, 14 módulos de backend e 30 tabelas. A atual tem cerca de 6 mil linhas de TypeScript (2,1 mil delas são o conteúdo do curso), 7 páginas, 3 módulos de rotas e 6 tabelas.

| Problema identificado | Tratamento |
|---|---|
| Diagnóstico de 12 dimensões, aula em seis etapas, questionários por módulo, avaliação final e pesquisa | Questionário de 4 perguntas e aula em cinco partes numa única página. Sem provas separadas |
| Seis itens de menu e informações repetidas | Cabeçalho simples, uma página de curso e uma de aula |
| Três cursos com conteúdo sobreposto | Um curso de 12 aulas com trilhas por nível |
| Tutor em chat aberto (até 40 mensagens por aula) | Feedback estruturado por envio, preso ao exercício, com limite de cinco envios |
| Dashboards, gráficos, conquistas e competências | Progresso e nota média. Para o RH, lista e acompanhamento individual |
| Versionamento, editor de cursos, geração de cursos por IA, ADDIE, turmas | Removidos. Conteúdo versionado no Git |
| Seis provedores, variáveis por provedor e configuração também no banco | Um cliente LLM configurado apenas por `AI_*` |
| Motor "demo" de cerca de 500 linhas | Avaliador local de cerca de 60 linhas, usado só como contingência e nos dados de demonstração |
| Tarefas longas no processo da API e heartbeat por minuto | Removidos |
| `packages/shared`, Recharts, papaparse, react-hook-form, Swagger, sonner, 15 dos 16 pacotes Radix | Removidos. Frontend de 33 para 12 dependências e API de 15 para 11 |
| Compose em modo produção com dados de demonstração e senha padrão | Compose exige `SEED_ADMIN_PASSWORD` e nunca cria participantes de demonstração em produção |
| Imagem copiava todo o build, inclusive dependências de desenvolvimento | Imagem final só com `dist`, frontend compilado e dependências de produção |

Foram preservados: a base de autenticação (bcrypt, sessão opaca em cookie HttpOnly, CSRF, rate limiting, Helmet), o mascaramento de dados pessoais, o tratamento da resposta do aluno como dado não confiável, a nota ponderada calculada no servidor, a identidade visual (paleta índigo, fonte Inter e logotipo) e boa parte do texto pedagógico, reescrito no novo formato.

## Riscos conhecidos e próximos passos

- **Docker.** As etapas da imagem foram reproduzidas localmente (deploy de produção, geração do Prisma Client, migrações, seed e servidor em modo produção servindo o frontend), mas `docker compose up --build` ainda não foi executado em uma máquina com Docker.
- **Qualidade do feedback depende do modelo.** Modelos pequenos podem errar o formato JSON com mais frequência. Nesse caso o sistema tenta de novo uma vez e depois usa o avaliador local, que é bem mais simples.
- **Manipulação da nota.** A resposta do aluno é delimitada e o prompt manda ignorar instruções, mas nenhum modelo é imune. Como a nota tem fim educacional e não gera decisões, o risco é baixo.
- **Rate limit por IP.** Em redes corporativas com IP compartilhado, o limite de envios por minuto pode ser atingido por várias pessoas ao mesmo tempo. Ajuste em `learning.routes.ts` se necessário.
- **Mudanças no conteúdo.** Os identificadores das aulas são gravados no banco. Renomear um `id` exige migração de dados. Aulas novas entram apenas em trilhas atribuídas depois da mudança.
- **Próximos passos sugeridos:** recuperação de senha por e-mail, troca obrigatória da senha inicial, importação de participantes em lote e exportação do progresso em CSV.
