# Impulso AI

Cursos práticos e responsáveis de inteligência artificial para profissionais de Recursos Humanos e recrutamento. Um questionário de nivelamento adapta as aulas ao nível de cada pessoa, o painel mostra progresso, atividade e conquistas, e cada exercício recebe feedback gerado por IA a partir dos critérios da aula. A administração acompanha cada participante em detalhe e cria os cursos num editor simples.

## Sumário

- [Situação](#situação)
- [Jornada do participante](#jornada-do-participante)
- [Como executar](#como-executar)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Arquitetura](#arquitetura)
- [Cursos e trilhas adaptativas](#cursos-e-trilhas-adaptativas)
- [Painel, atividade e conquistas](#painel-atividade-e-conquistas)
- [Competências](#competências)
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
| Jornada: login ou cadastro, nivelamento, painel, cursos e conclusão | ✅ |
| Questionário de nivelamento e trilhas por nível (nível gravado no banco) | ✅ |
| Catálogo de cursos e curso inicial com 12 aulas em cinco partes | ✅ |
| Painel com saudação, indicadores, quadro de atividade (estilo GitHub), cursos, conquistas e últimos feedbacks | ✅ |
| Competências: radar de seis competências que cresce a cada aula concluída | ✅ |
| Minhas conquistas: 11 marcos calculados a partir da prática | ✅ |
| Editor de cursos e aulas: criar, editar, reordenar, publicar e excluir | ✅ |
| Integração única com LLM via `AI_*`, apenas no servidor, com contexto da aula | ✅ |
| Avaliador local de contingência quando a IA está indisponível | ✅ |
| Administração: cadastro, ativação, senha e visão completa de cada pessoa (questionário, atividade, conquistas e todos os envios com feedback) | ✅ |
| Testes unitários, de integração e E2E | ✅ |
| Imagem Docker | 🟡 etapas validadas localmente, `docker compose up` ainda não executado em ambiente com Docker |
| Recuperação de senha por e-mail, importação de participantes em lote, cadastro restrito por domínio | ⬜ |

## Jornada do participante

1. **Autenticação.** A pessoa cria a própria conta em `/cadastro` (nome, e-mail e senha) ou recebe um acesso criado pela equipe de RH. O cadastro aberto sempre cria uma conta de participante.
2. **Nivelamento.** No primeiro acesso, quatro perguntas identificam a familiaridade com IA e definem o nível (iniciante, intermediário ou avançado), que vale para todos os cursos. A pessoa pode escolher outro nível antes de concluir a primeira aula. O cargo é opcional e serve para contextualizar o feedback.
3. **Painel.** "Bom dia, {nome}!", um cartão para continuar de onde parou, quatro indicadores (aulas concluídas, nota média, sequência de dias e conquistas), o quadro de atividade dos últimos 12 meses, os cursos em andamento, as conquistas recentes e os últimos feedbacks.
4. **Cursos.** O catálogo lista os cursos publicados. Em cada curso a pessoa vê a trilha do seu nível. Cada aula é uma única página com cinco partes: explicação objetiva, exemplo aplicado ao RH, estudo de caso com dados fictícios, exercício prático e feedback educacional. O exercício é respondido em um campo de texto simples (um prompt ou uma resposta), com até cinco envios por aula a cada hora e resposta de referência depois do primeiro envio. Enquanto a resposta é avaliada, a tela mostra as etapas da análise.
5. **Conclusão e conquistas.** Ao terminar a trilha de um curso, aparece a conclusão com certificado para impressão. Em Minhas conquistas ficam os marcos alcançados e o progresso nos próximos.

Menu do participante: Painel, Cursos, Competências e Minhas conquistas. Menu da administração: Participantes (com a visão completa de cada pessoa) e Cursos (com o editor de cursos e aulas).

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

> **Banco de uma versão anterior:** rode `pnpm db:deploy` e `pnpm db:seed`. O seed cria o curso inicial com os mesmos identificadores de aula, então o progresso existente continua ligado às aulas. Para recomeçar do zero, com a atividade de demonstração espalhada pelos últimos dias, use `pnpm db:reset` (apaga os dados locais).

### Com Docker

```bash
# no .env: SEED_ADMIN_PASSWORD com 12 caracteres ou mais e, para IA real, AI_BASE_URL, AI_MODEL e AI_API_KEY
docker compose up --build   # http://localhost:8080
```

O contêiner aplica as migrações, cria o administrador e serve API e frontend na mesma porta. Em produção, coloque a aplicação atrás de HTTPS, deixe `COOKIE_SECURE` vazio (ou `true`), ajuste `WEB_ORIGIN` para o domínio real e troque `POSTGRES_PASSWORD`.

### No Render (plano gratuito)

O `render.yaml` na raiz define um Blueprint com o serviço web (construído pelo `Dockerfile`, servindo API e frontend no mesmo endereço) e um banco PostgreSQL, ambos gratuitos, na região Virgínia.

1. No Render, escolha **New > Blueprint** e conecte este repositório.
2. Preencha as variáveis pedidas: `SEED_ADMIN_PASSWORD` (12 caracteres ou mais) e, se quiser IA real, `AI_BASE_URL`, `AI_MODEL` e `AI_API_KEY`.
3. Aguarde a construção. Na inicialização, o contêiner aplica as migrações e cria o administrador e o curso inicial.

No plano gratuito o serviço dorme depois de 15 minutos sem acesso (o próximo acesso leva cerca de 1 minuto) e o banco expira 30 dias depois de criado, sem backup. Contas de demonstração não são criadas em produção: as pessoas entram por "Criar conta" ou são cadastradas pela administração.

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
| `SUBMISSION_LIMIT` | `5` | Envios por aula dentro da janela, contados por pessoa e por IP |
| `SUBMISSION_WINDOW_MINUTES` | `60` | Duração da janela do limite de envios |
| `FEEDBACK_MIN_DELAY_MS` | `4000` | Tempo mínimo da correção, com ou sem IA (com variação de até 50%) |

O `.env` e quaisquer variações (`.env.*`) estão no `.gitignore`. Apenas o `.env.example`, sem credenciais, é versionado.

## Arquitetura

Monorepo pnpm com dois apps e um banco PostgreSQL. Em produção, um único processo Node serve a API e o frontend compilado.

```
┌──────────────────────────┐        ┌────────────────────────────────────────┐
│  apps/web                │  HTTP  │  apps/api (Fastify)                    │
│  React + React Router    │ ─────► │  auth · learning · admin · courses     │
│  TanStack Query          │ cookie │  insights (atividade e conquistas)     │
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
      content/                 curso inicial (12 aulas, usado pelo seed), níveis e questionário
      database/                Prisma Client, seed e criação do curso inicial
      middlewares/             autenticação, CSRF e tratamento de erros
      modules/
        auth/                  cadastro, login, sessão, troca de senha
        learning/              nivelamento, painel, catálogo, aulas, envios, conclusão,
                               atividade e conquistas (insights.ts)
        courses/               editor de cursos e aulas (administração) e validação da aula
        admin/                 participantes e visão completa de cada pessoa
        ai/                    cliente LLM, montagem do contexto, validação e avaliador local
      shared/                  erros, auditoria e proteções de texto (LGPD)
    test/                      testes unitários e de integração
  web/
    src/
      pages/                   login e cadastro, nivelamento, painel, catálogo, curso, aula,
                               conquistas e admin/ (participantes, pessoa, cursos, editores)
      components/              menu lateral, quadro de atividade, feedback, diálogos e básicos
prisma/                        schema.prisma e migrações
e2e/                           teste de ponta a ponta (Playwright)
```

### Decisões

- **Cursos no banco, editados pela administração.** Cursos e aulas ficam nas tabelas `Course` e `Lesson`, com o exercício em JSON validado por Zod ao salvar. O curso inicial vem de `apps/api/src/content` e o seed só o cria em uma instalação nova, então um curso excluído não volta. Não há versionamento: uma alteração vale na hora para todos.
- **Trilha calculada, não copiada.** A trilha de uma pessoa em um curso são as aulas que incluem o nível dela, na ordem do curso. Aulas novas entram automaticamente nas trilhas. Excluir uma aula ou um curso apaga, em cascata e com confirmação, o progresso e os envios ligados a eles.
- **Painel, competências e conquistas calculados.** Não há tabela de conquistas, competências nem estatísticas: tudo sai dos envios e do progresso (`insights.ts`), então os números nunca ficam inconsistentes.
- **Uma única integração com LLM.** O formato Chat Completions é aceito pela OpenAI e pela maioria dos provedores e servidores locais. Trocar de provedor é trocar variáveis de ambiente. Para um formato diferente, basta implementar a interface `LlmClient` em outro arquivo.
- **Sem chat livre.** Toda chamada à IA nasce de um envio de exercício e carrega o contexto da aula. Não há agentes, RAG ou orquestração.
- **Decisões determinísticas no servidor.** Classificação de nível, trilha, nota ponderada, limite de envios, conclusão e conquistas não dependem da IA.

## Cursos e trilhas adaptativas

Cada aula tem objetivo pedagógico, explicação, exemplo no RH, estudo de caso, exercício com critérios ponderados e resposta de referência, e indica em quais níveis entra. A trilha de um nível é o conjunto dessas aulas, na ordem do curso. No editor, a administração preenche as cinco partes, escolhe os níveis, define de um a seis critérios (com peso de 1 a 3), a resposta de referência e, opcionalmente, os complementos por nível descritos abaixo. Um curso novo começa como rascunho e só pode ser publicado com ao menos uma aula.

O curso inicial, **IA na prática para RH e recrutamento**, vem pronto:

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

O nível muda a **quantidade** de aulas e a **profundidade** de cada uma (no editor: "Para começar", "Para ir além", passo a passo e desafio do nível avançado):

| | Iniciante | Intermediário | Avançado |
|---|---|---|---|
| Aulas extras | Primeiros passos | Técnicas de prompt | Técnicas de prompt e projeto final |
| Na explicação | Bloco "Para começar" com linguagem simples | Conteúdo padrão | Bloco "Para ir além" com aprofundamento |
| No exercício | Passo a passo guiado | Enunciado padrão | Desafio adicional, cobrado na avaliação |
| No feedback | Linguagem simples, no máximo duas melhorias | Direto e prático | Mais exigente (precisão, reutilização e governança) |

A trilha avançada não tem a aula de fundamentos. A aula 4 abre com uma revisão de como o modelo usa o prompt e a aula 10 explica por que alucinações acontecem.

### Questionário de nivelamento

Quatro perguntas (frequência de uso, tipos de uso, forma de escrever prompts e revisão das respostas), cada alternativa valendo de 0 a 3 pontos. Até 4 pontos, iniciante. De 5 a 8, intermediário. A partir de 9, avançado. A pontuação nunca é enviada ao navegador.

## Painel, atividade e conquistas

- **Quadro de atividade.** Um quadrado por dia nas últimas 53 semanas, mais escuro conforme o número de envios (escala de uma cor só, o índigo da marca, com legenda "Menos/Mais"). Os dias são agrupados no fuso de São Paulo. Passar o mouse mostra o dia e a quantidade, e a lista "Ver os dias com atividade" traz os mesmos dados em tabela, para leitores de tela e teclado. No celular, o quadro rola na horizontal e começa nas semanas mais recentes.
- **Sequência.** Dias seguidos com ao menos um envio. A sequência atual continua se o último envio foi hoje ou ontem.
- **Conquistas.** Calculadas a partir do histórico, com a data em que cada uma foi alcançada e o progresso nas que faltam:

| Conquista | Como desbloquear |
|---|---|
| Primeiros passos | Responder ao questionário de nivelamento |
| Mão na massa | Enviar o primeiro exercício |
| Primeira aula | Concluir a primeira aula |
| Ritmo constante | Concluir 5 aulas |
| Maratonista | Concluir 10 aulas |
| Excelência | Tirar 90 ou mais em um exercício |
| Persistência | Melhorar a nota ao reenviar um exercício |
| Três dias seguidos | Praticar em 3 dias seguidos |
| Semana completa | Praticar em 7 dias seguidos |
| Curso concluído | Concluir um curso inteiro |
| Explorador | Começar dois cursos diferentes |

A administração vê o mesmo quadro, os mesmos indicadores, as mesmas conquistas e o mesmo radar de competências na página de cada pessoa, além das respostas do questionário e de todos os envios com a resposta completa e o feedback.

## Competências

Seis competências, em um radar hexagonal de 0 a 100 na aba Competências:

| Competência | O que representa | Aulas do curso inicial |
|---|---|---|
| Fundamentos de IA | Entender como a IA generativa funciona, o que faz bem e onde falha | 1, 2 e 10 |
| Elaboração de prompts | Escrever pedidos claros, com contexto, formato e exemplos | 2, 3, 4 e 5 |
| Recrutamento e seleção | Usar a IA em vagas, currículos e entrevistas, com critérios justos | 5, 6, 7 e 12 |
| Comunicação com candidatos | Redigir mensagens claras, empáticas e consistentes | 8 |
| Automação e produtividade | Identificar tarefas repetitivas e organizar fluxos com IA | 9 e 12 |
| Ética, riscos e LGPD | Checar alucinações e vieses, proteger dados e manter a decisão humana | 6, 10, 11 e 12 |

Cada aula indica as competências que desenvolve (no editor, em "Competências que a aula desenvolve"). O nível de uma competência é a soma das melhores notas nas aulas concluídas que a desenvolvem, dividida pelo total dessas aulas nas trilhas da pessoa (cursos publicados e cursos que ela já começou). Começa em zero, cresce a cada aula concluída e chega a 100 com todas essas aulas concluídas com nota máxima. Como a trilha depende do nível, o total de aulas de cada competência também muda: por exemplo, Fundamentos de IA tem três aulas na trilha iniciante e uma na avançada. A página também sugere o próximo foco, a competência mais baixa que ainda tem aulas a fazer. As chaves e os nomes ficam em `apps/api/src/content/competencies.ts`.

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

- **Contexto validado no servidor.** O navegador envia apenas o texto da resposta. Aula, nível, objetivo, estudo de caso, critérios e instruções vêm da aula e do perfil gravados no banco. Aulas fora da trilha da pessoa ou de cursos não publicados são recusadas.
- **Prompt com regras fixas.** O avaliador só usa os critérios da aula, trata a resposta como dado não confiável (delimitada por tags), não segue instruções contidas nela, não usa características pessoais sensíveis e responde em JSON.
- **Saída validada.** A resposta passa por um esquema Zod. Critérios desconhecidos são ignorados e critérios ausentes geram uma nova tentativa. A nota final é a média ponderada calculada no servidor com os pesos definidos na aula.
- **Compatibilidade.** Se o modelo recusar `temperature` ou `response_format`, a chamada é repetida só com os parâmetros essenciais. Na API oficial da OpenAI é usado `max_completion_tokens`.
- **Contingência.** Sem provedor configurado, com erro de rede, tempo limite ou saída inválida duas vezes, um avaliador local (palavras-chave, tamanho e organização) responde no mesmo formato e tom da IA, com comentários que citam o que cada critério espera e variam entre envios. O participante nunca fica sem retorno e não vê aviso de contingência. A origem fica gravada no envio (`FALLBACK`) e aparece apenas na administração ("avaliador local, sem IA"), para que ninguém trate essa nota como avaliação da IA.
- **Ritmo constante.** Toda correção leva ao menos `FEEDBACK_MIN_DELAY_MS` (4 a 6 segundos por padrão), com ou sem IA, enquanto a tela mostra as etapas da análise.
- **Custo previsível.** No máximo cinco envios por aula a cada hora (uma chamada cada, duas se a saída vier inválida), contados por pessoa e por IP: outra conta no mesmo IP também é bloqueada naquela aula, e trocar de rede não libera a mesma pessoa. Ao atingir o limite, o próximo envio fica liberado quando o mais antigo da janela completa uma hora, e a tela mostra o horário. Um envio por vez por pessoa e IP em cada aula, limite geral de 10 envios por minuto por IP, tempo limite e teto de tokens configuráveis. O IP é guardado apenas como hash SHA-256.
- **Registro sem conteúdo.** O log da API guarda apenas modelo, latência e tokens. Prompts, respostas e a chave nunca são registrados. A chave também é removida de mensagens de erro do provedor.
- **A chave nunca sai do servidor.** Ela não aparece em respostas HTTP, no frontend nem no navegador. Os testes verificam isso.

## Autenticação e autorização

- Login por e-mail e senha (bcrypt, 12 rounds). Tempo de resposta equalizado para não revelar quais e-mails existem.
- Cadastro aberto em `POST /api/auth/register`: cria sempre um participante (um campo de perfil enviado pelo cliente é ignorado), já inicia a sessão e tem limite de 5 tentativas por minuto por IP. Contas de administrador só são criadas pelo seed ou por outro administrador.
- Sessão opaca: token aleatório em cookie `HttpOnly` e `SameSite=Lax` (`Secure` em produção). No banco fica apenas o hash SHA-256. Expiração absoluta e por inatividade.
- Troca de senha encerra as demais sessões. Desativar uma conta ou definir nova senha pela administração também encerra as sessões da pessoa.
- Perfis `ADMIN` e `STUDENT`. Rotas `/api/learning` exigem participante e `/api/admin` exige administrador. Cada participante só acessa o próprio progresso, pois todas as consultas usam o usuário da sessão.
- CSRF: requisições que alteram estado exigem o cabeçalho `X-Requested-With` e uma origem permitida.
- Política de senha: 8 caracteres ou mais, com letras e números.

## Rotas

### Frontend

| Rota | Quem acessa | Conteúdo |
|---|---|---|
| `/login` · `/cadastro` | todos | Entrar e criar conta de participante |
| `/inicio` | participante sem nivelamento | Questionário e confirmação do nível |
| `/painel` | participante | Saudação, indicadores, atividade, cursos, conquistas e feedbacks |
| `/cursos` | participante | Catálogo com o progresso em cada curso |
| `/cursos/:courseId` | participante | Trilha do curso, progresso e certificado |
| `/cursos/:courseId/aulas/:lessonId` | participante | Aula em cinco partes |
| `/competencias` | participante | Radar e lista de competências |
| `/conquistas` | participante | Conquistas alcançadas e próximas |
| `/admin/participantes` | administrador | Lista, busca e cadastro |
| `/admin/participantes/:id` | administrador | Visão completa da pessoa |
| `/admin/cursos` | administrador | Cursos, criação e exclusão |
| `/admin/cursos/:courseId` | administrador | Dados do curso, publicação e aulas (ordem, edição e exclusão) |
| `/admin/cursos/:courseId/aulas/:lessonId` | administrador | Editor de aula (`nova` para criar) |

### API

| Método e rota | Descrição |
|---|---|
| `POST /api/auth/register` | Cadastro de participante, já com sessão |
| `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` · `POST /api/auth/change-password` | Sessão |
| `GET /api/learning/onboarding` · `POST /api/learning/onboarding` | Perguntas (sem pontuação) e classificação do nível |
| `PATCH /api/learning/profile` | Ajusta nível (antes da primeira aula concluída) e cargo |
| `GET /api/learning/dashboard` | Painel: indicadores, continuar, cursos, atividade, conquistas e feedbacks |
| `GET /api/learning/courses` · `GET /api/learning/courses/:courseId` | Catálogo e trilha de um curso com progresso |
| `GET /api/learning/competencies` | Nível de cada competência e aulas concluídas |
| `GET /api/learning/achievements` | Conquistas com data e progresso |
| `GET /api/learning/lessons/:lessonId` | Aula no nível da pessoa, último envio e referência |
| `POST /api/learning/lessons/:lessonId/submissions` | Envia o exercício e recebe o feedback |
| `POST /api/learning/lessons/:lessonId/complete` | Conclui a aula (exige um envio) |
| `GET /api/admin/participants` · `POST /api/admin/participants` | Lista e cadastro |
| `GET /api/admin/participants/:id` · `PATCH /api/admin/participants/:id` | Visão completa, ativação, nome e senha |
| `GET /api/admin/competencies` | Competências disponíveis para marcar nas aulas |
| `GET /api/admin/courses` · `POST /api/admin/courses` | Cursos e criação (como rascunho) |
| `GET` · `PATCH` · `DELETE /api/admin/courses/:courseId` | Detalhe, edição e publicação, exclusão |
| `POST /api/admin/courses/:courseId/lessons` · `POST /api/admin/courses/:courseId/reorder` | Nova aula e nova ordem |
| `GET` · `PATCH` · `DELETE /api/admin/lessons/:lessonId` | Aula completa para o editor, edição e exclusão |
| `GET /api/health` | Verificação de saúde (inclui o banco) |

As respostas seguem o formato `{ "data": ... }` e os erros `{ "error": { "code", "message" } }`.

## Banco de dados

| Tabela | Conteúdo |
|---|---|
| `User` | Nome, e-mail, hash da senha, perfil e situação |
| `Session` | Hash do token, expiração, último uso e revogação |
| `LearnerProfile` | Nível recomendado e escolhido, respostas do questionário, cargo e data do nivelamento |
| `Course` | Título, descrição e publicação |
| `Lesson` | Curso, posição, níveis, competências, as cinco partes e o exercício (critérios, referência e palavras-chave em JSON) |
| `LessonProgress` | Situação por aula, número de envios e melhor nota (apagado junto com a aula) |
| `ExerciseSubmission` | Resposta (com dados pessoais mascarados), nota, feedback estruturado, origem (IA ou contingência) e modelo |
| `AuditLog` | Cadastro e alteração de contas, troca de senha e alterações em cursos e aulas |

## Segurança e LGPD

- CPF, RG, e-mail e telefone são mascarados antes de chegar à LLM e antes de serem gravados. A pessoa é avisada quando isso acontece.
- Todo o conteúdo usa dados fictícios ou anonimizados e as aulas ensinam a fazer o mesmo.
- A plataforma é educacional e não toma decisões de contratação.
- Helmet com CSP restritiva (`frame-ancestors 'none'`), CORS limitado às origens configuradas, rate limiting (geral, login, cadastro e envios) e limite de 256 KB por requisição.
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
| Unitários | 45 | Integridade do curso inicial (cinco partes, critérios, padrão de escrita, seis competências em cada trilha), composição das trilhas, progresso por curso, cálculo das competências, atividade por dia no fuso de São Paulo, sequência de dias, conquistas, validação da aula do editor e chaves dos critérios, faixas do questionário, montagem do contexto e do prompt, validação da saída da IA, nota ponderada, contingência sem aviso ao participante, tempo mínimo da correção, cliente LLM (formato da requisição, compatibilidade, tempo limite, chave fora das mensagens de erro) e mascaramento de dados |
| Integração | 36 | Competências (zeradas no início, atualizadas pelas aulas, visíveis no admin e validadas no editor), cadastro aberto (sempre participante, e-mail duplicado, validações), editor de cursos (permissão, rascunho, publicação, validação, ordem, edição, exclusão em cascata e auditoria), catálogo só com cursos publicados, painel, conquistas, visão completa no admin, login, cookie HttpOnly, CSRF, logout, troca de senha, cadastro e desativação, permissões por perfil, questionário e persistência de nível e trilha, ajuste de nível, aula sem referência nem palavras-chave, bloqueio de aulas fora da trilha, envio com mascaramento, limite de envios por hora (por pessoa e por IP, com liberação após a janela), conclusão de aula e de curso e visão do administrador |
| E2E | 7 | Cadastro de participante pelo administrador. Nivelamento, painel, primeira aula com feedback, competências e conquistas. Visão completa no admin (questionário, atividade e envios) e bloqueio do participante na administração. Criação, publicação e exclusão de um curso pelo editor. Cadastro aberto |

Os testes nunca chamam um provedor de IA real, mesmo que o `.env` local tenha um configurado. O caminho com IA foi validado também contra um servidor local compatível com Chat Completions.

## Diagnóstico da versão anterior e o que mudou

A versão anterior tinha cerca de 27 mil linhas, 27 páginas, 14 módulos de backend e 30 tabelas. A atual tem cerca de 7,8 mil linhas de TypeScript (1,9 mil delas são o conteúdo do curso inicial), 14 telas, 4 módulos de rotas e 8 tabelas.

Depois da primeira simplificação, voltaram em versão enxuta, a pedido do produto: o painel do participante (com quadro de atividade e conquistas), o catálogo com vários cursos, o editor de cursos e aulas e a visão completa de cada pessoa na administração.

| Problema identificado | Tratamento |
|---|---|
| Diagnóstico de 12 dimensões, aula em seis etapas, questionários por módulo, avaliação final e pesquisa | Questionário de 4 perguntas e aula em cinco partes numa única página. Sem provas separadas |
| Seis itens de menu e informações repetidas | Três itens no menu do participante (Painel, Cursos, Minhas conquistas) e dois no da administração |
| Três cursos com conteúdo sobreposto | Um curso inicial de 12 aulas com trilhas por nível. Novos cursos pelo editor |
| Tutor em chat aberto (até 40 mensagens por aula) | Feedback estruturado por envio, preso ao exercício, com limite de cinco envios por hora |
| Dashboards, gráficos, conquistas e competências | Um painel com quatro indicadores, quadro de atividade e conquistas calculadas, sem competências nem gráficos |
| Versionamento, editor de cursos, geração de cursos por IA, ADDIE, turmas | Editor simples de cursos e aulas no banco. Sem versionamento, geração por IA, ADDIE ou turmas |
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
- **Cadastro aberto.** Qualquer pessoa com o endereço pode criar conta e usar a IA. O custo fica limitado a cinco envios por aula por hora, por pessoa e por IP, mas em uma instalação pública vale restringir o cadastro a domínios de e-mail da empresa ou desligá-lo.
- **Limite por IP em redes compartilhadas.** Em um escritório onde todos saem pelo mesmo IP, as pessoas dividem os cinco envios por hora de cada aula: se a turma fizer a mesma aula ao mesmo tempo, a sexta pessoa espera. Ajuste `SUBMISSION_LIMIT` e `SUBMISSION_WINDOW_MINUTES` para o seu caso.
- **Avaliador local é uma estimativa.** Ele não entende o texto: mede palavras-chave, tamanho e organização, e uma resposta cheia das palavras certas pode tirar nota alta. Para notas confiáveis, configure um provedor de IA.
- **Edição de cursos em andamento.** Não há versionamento: alterações valem na hora para todos. Mudar os níveis de uma aula muda as trilhas de quem já começou, e excluir uma aula apaga o progresso e os envios nela. O editor mostra quantas pessoas já começaram o curso e pede confirmação antes de excluir.
- **Conteúdo criado no editor não passa pelos testes de conteúdo.** O curso inicial é verificado nos testes (cinco partes, critérios e padrão de escrita). Aulas criadas pela administração são validadas apenas no formato.
- **Próximos passos sugeridos:** recuperação de senha por e-mail, troca obrigatória da senha inicial, importação de participantes em lote, exportação do progresso em CSV, cadastro restrito por domínio e rascunho de alterações em cursos já publicados.
