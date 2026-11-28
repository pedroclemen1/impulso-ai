# Impulso AI

Plataforma de capacitação em Inteligência Artificial e LLMs para profissionais de Recursos Humanos, recrutamento e seleção.

O Impulso AI combina um LMS moderno, um tutor inteligente com método socrático e uma camada de inteligência pedagógica. A plataforma diagnostica o conhecimento inicial, ensina de forma contextualizada, estimula o raciocínio, acompanha a evolução e mede o desenvolvimento de competências.

## Sumário

- [Como executar](#como-executar)
- [Acessos de exemplo](#acessos-de-exemplo)
- [Funcionalidades](#funcionalidades)
- [Proposta pedagógica](#proposta-pedagógica)
- [Arquitetura](#arquitetura)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Provedores de IA](#provedores-de-ia)
- [Indicadores educacionais](#indicadores-educacionais)
- [Segurança e LGPD](#segurança-e-lgpd)
- [Testes](#testes)
- [Decisões técnicas](#decisões-técnicas)
- [Limitações conhecidas e próximos passos](#limitações-conhecidas-e-próximos-passos)

## Como executar

### Com Docker (recomendado)

```bash
docker compose up --build
```

Acesse http://localhost:8080. O contêiner aplica as migrações, popula o banco com o curso principal, turmas e participantes de exemplo e inicia a aplicação.

### Em desenvolvimento (sem Docker)

Pré-requisitos: Node.js 20 ou superior e pnpm 10.

```bash
pnpm install
cp .env.example .env

# Terminal 1: PostgreSQL local embutido (dispensa Docker)
pnpm db:local

# Terminal 2: migrações, dados iniciais e servidores
pnpm db:deploy
pnpm db:generate
pnpm db:seed
pnpm dev
```

Frontend em http://localhost:5173 e API em http://localhost:3333. A documentação OpenAPI fica em http://localhost:3333/api/docs.

## Acessos de exemplo

Disponíveis apenas no ambiente local, criados pelo seed.

| Perfil | E-mail | Senha |
|---|---|---|
| Super administrador | admin@impulso.ai | Impulso@2026 (no Docker: Impulso@Demo2026) |
| Participante que concluiu o curso | ana.moura@impulso.ai | Aluno@2026 |
| Participante na metade do curso | gabriela.teixeira@impulso.ai | Aluno@2026 |
| Participante que só fez o diagnóstico | natalia.ribeiro@impulso.ai | Aluno@2026 |
| Participante que ainda não começou | otavio.campos@impulso.ai | Aluno@2026 |

Em produção o seed não cria participantes de exemplo e exige uma senha forte para o administrador (`SEED_ADMIN_PASSWORD`).

## Funcionalidades

### Participante

- Dashboard com "Continue aprendendo", progresso, próxima atividade, competências, conquistas e histórico.
- Diagnóstico inicial com 12 dimensões e seis tipos de questão, classificação em quatro níveis e perfil de aprendizagem com trilha sugerida.
- Aula em seis etapas: Aprender, Contextualizar, Praticar, Refletir, Aprimorar e Consolidar.
- Tutor socrático integrado à aula, com pistas progressivas, solução comentada liberada após tentativas suficientes e consolidação da aprendizagem.
- Avaliação de atividades por rubrica, com nota por critério, pontos fortes e melhorias.
- Avaliações de módulo, avaliação final, pesquisa de satisfação e certificado imprimível.
- Competências, histórico de aprendizagem e perfil.

### Administração

- Visão geral com indicadores calculados a partir dos registros do banco, gráficos e filtros por período, curso, turma e participante.
- Cursos com editor em árvore (módulos, aulas, atividades, rubricas, questionários), versionamento, publicação explícita, duplicação, arquivamento e pré-visualização como participante em cada nível.
- Criação de cursos com IA por etapas (estrutura, módulos, avaliações), com nova tentativa sem duplicar e geração de módulos adicionais.
- Visão ADDIE por curso: Análise, Design, Desenvolvimento, Implementação e Avaliação.
- Participantes com cadastro, edição, ativação e importação por CSV com relatório de erros.
- Acompanhamento individual com diagnóstico, evolução em três momentos, tentativas, feedbacks, dificuldades recorrentes e insights pedagógicos gerados por IA.
- Turmas, alocações individuais, múltiplas e por turma, sem duplicidade por versão.
- Fila de avaliações com revisão manual e histórico completo.
- Relatórios em CSV e configurações de IA com teste de conexão e registro de uso.

## Proposta pedagógica

| Princípio | Como aparece na plataforma |
|---|---|
| Diagnóstico inicial | Questões objetivas, cenários práticos e autopercepção. A classificação combina 75% de desempenho objetivo e 25% de autopercepção, e a autopercepção nunca eleva o nível acima do que o desempenho sustenta. |
| Sem exclusão | O nível muda a ênfase da trilha (reforço, padrão ou revisão rápida), mas todo conteúdo fundamental continua acessível. |
| Personalização | Iniciantes recebem explicações introdutórias e passos guiados. Níveis avançados recebem aprofundamentos e desafios extras. |
| Feedback socrático | O tutor reconhece acertos, aponta lacunas e faz perguntas, sem entregar a resposta de imediato. |
| Avaliação por rubrica | A IA sugere notas por critério. Pesos e critérios vêm sempre da rubrica do administrador e a nota ponderada é calculada no backend. |
| Evidência de aprendizagem | Primeira resposta, feedback recebido e resposta revisada ficam registrados, o que permite análise quantitativa e qualitativa. |

A evolução do participante é acompanhada em três momentos:

```
Diagnóstico      Durante o curso      Avaliação final
   35%      →         62%        →         87%

Evolução de conhecimento: +52 p.p.     Ganho normalizado: 80%
```

### Como o diagnóstico forma o perfil

1. As questões fechadas geram duas notas separadas. A nota objetiva vem das questões com gabarito (múltipla escolha, verdadeiro ou falso e cenários com pontuação parcial). A nota de autopercepção vem das escalas de familiaridade, frequência de uso e confiança.
2. O nível de 1 a 4 é calculado por regras fixas a partir dessas notas, com limites para que a autopercepção não supere o desempenho real.
3. As respostas abertas (atividades profissionais e dificuldades) não alteram o nível. Elas passam por remoção automática de dados pessoais e são salvas no perfil do participante, assim como os objetivos marcados.
4. Esse perfil é usado pela IA para contextualizar exemplos e orientar o tutor, sempre tratado como dado do participante e nunca como instrução.
5. As notas por competência do diagnóstico definem a ênfase de cada módulo na trilha e servem de base para medir a evolução até a avaliação final.

## Arquitetura

Monólito modular, simples de executar e manter.

```
┌──────────────────────────┐        ┌───────────────────────────────────────────┐
│  apps/web                │  HTTP  │  apps/api (Fastify)                       │
│  React + React Router    │ ─────► │  auth · users · cohorts · courses         │
│  TanStack Query          │ cookie │  enrollments · assessments · activities   │
│  Tailwind + shadcn/ui    │HttpOnly│  learning · tutor · analytics · ai        │
└──────────────────────────┘        └──────────────┬──────────────┬─────────────┘
                                                   │ Prisma       │ AIProvider
                                            ┌──────▼─────┐  ┌─────▼──────────────┐
                                            │ PostgreSQL │  │ OpenAI · Anthropic │
                                            └────────────┘  │ Gemini · Ollama    │
                                                            │ Motor local        │
                                                            └────────────────────┘
```

Decisões pedagógicas fundamentais (classificação, progresso, conclusão, nota ponderada e trilha) são determinísticas. A IA é usada para contextualizar, explicar, gerar exemplos e dar feedback.

**Frontend:** React 18, TypeScript (strict), Vite, React Router, Tailwind CSS, componentes no padrão shadcn/ui, Lucide, TanStack Query, React Hook Form, Zod e Recharts.

**Backend:** Node.js, TypeScript, Fastify 5, Prisma 6, PostgreSQL, Zod e OpenAPI.

## Estrutura do projeto

```
apps/
  api/
    src/
      config/        variáveis de ambiente validadas
      database/      Prisma Client e seed (conteúdo dos cursos)
      middlewares/   autenticação, CSRF e tratamento de erros
      modules/       auth, users, cohorts, courses, enrollments, assessments,
                     activities, learning, tutor, ai, analytics, competencies, certificates
      shared/        erros, HTTP, auditoria, texto e LGPD, autorização
    test/            testes unitários e de integração
  web/
    src/             components, features, pages, layouts, routes, providers, lib
packages/shared/     constantes e esquemas Zod compartilhados
prisma/              schema.prisma e migrações
e2e/                 testes end-to-end (Playwright)
```

## Provedores de IA

Configure em `.env` (`AI_PROVIDER`) e ajuste no painel em Configurações de IA.

| Provedor | Variáveis |
|---|---|
| `demo` (motor local, padrão) | nenhuma |
| `openai` | `OPENAI_API_KEY`, `OPENAI_MODEL` |
| `anthropic` | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` |
| `gemini` | `GEMINI_API_KEY`, `GEMINI_MODEL` |
| `openai_compatible` | `OPENAI_COMPATIBLE_BASE_URL`, `OPENAI_COMPATIBLE_API_KEY`, `OPENAI_COMPATIBLE_MODEL` |
| `ollama` | `OLLAMA_BASE_URL`, `OLLAMA_MODEL` |

O motor local funciona sem chave de API e usa regras baseadas na rubrica. Ele também assume quando o provedor configurado falha, e nesses casos a avaliação é marcada para revisão humana. Conteúdos, questionários objetivos e progresso funcionam mesmo com a IA indisponível. As chaves nunca são expostas ao frontend e os registros de uso guardam apenas metadados (provedor, modelo, operação, tokens, latência, status e custo estimado).

## Indicadores educacionais

| Indicador | Definição |
|---|---|
| Taxa de conclusão | Alocações concluídas divididas pelas alocações elegíveis |
| Taxa de ativação | Participantes que iniciaram divididos pelos participantes alocados |
| Evolução de conhecimento | Avaliação final menos diagnóstico, em pontos percentuais |
| Ganho normalizado | (final menos inicial) dividido por (100 menos inicial), não calculado quando a nota inicial é 100 |
| Evolução após feedback | Última tentativa válida menos a primeira tentativa da mesma atividade |
| Domínio por competência | Média ponderada das evidências associadas à competência |
| Taxa de aprovação | Aprovados divididos pelos participantes que fizeram a avaliação final |
| Engajamento | Dias ativos, aulas concluídas, atividades, interações com o tutor e retornos |
| Tempo de aprendizagem | Soma das sessões ativas, pausas acima de 5 minutos não contam |
| Satisfação e aplicabilidade | Pesquisa pós-curso, exibida separada dos resultados objetivos por ser autodeclarada |

Todos os indicadores podem ser exportados em CSV.

## Segurança e LGPD

- Senhas com bcrypt e sessões em cookies HttpOnly com SameSite, expiração absoluta e por inatividade.
- Proteção CSRF por cabeçalho e verificação de origem, CORS restritivo, rate limiting e limite de tamanho das requisições.
- Autorização por perfil e por recurso. Um participante nunca acessa matrículas, avaliações ou conversas de outro.
- Markdown renderizado sem HTML bruto e Prisma contra SQL injection.
- CPF, RG, e-mail e telefone são mascarados antes de chegar às LLMs e de serem salvos.
- Respostas dos participantes são tratadas como dados nos prompts, e tentativas de manipulação são encaminhadas para revisão.
- Auditoria das operações administrativas.
- A plataforma é educacional e não toma decisões automatizadas de contratação.

## Testes

```bash
pnpm lint          # ESLint
pnpm typecheck     # TypeScript em todos os pacotes
pnpm test          # testes unitários e de integração da API (banco impulso_test)
pnpm test:e2e      # Playwright, com pnpm dev em execução
```

| Suíte | Resultado |
|---|---|
| Unitários | 36 aprovados |
| Integração | 17 aprovados |
| End-to-end | 7 aprovados |

Os testes unitários cobrem pontuação e classificação diagnóstica, progresso e conclusão, indicadores, nota ponderada, regras adaptativas, autorização, validação das respostas da IA e proteções de dados. Os de integração cobrem autenticação, criação e publicação de cursos, CSV, alocações, a jornada do participante e o isolamento entre participantes. O E2E percorre a jornada completa: o administrador gera e publica um curso com IA, cadastra e aloca um participante, que faz o diagnóstico, realiza a atividade com o tutor, revisa, conclui o curso e recebe o certificado. Por fim, o administrador confere os indicadores e o teste verifica o bloqueio de acessos indevidos.

## Decisões técnicas

- **Versionamento de cursos.** Módulos, aulas, atividades e avaliações pertencem a uma versão. Publicar congela a versão e editar depois cria um novo rascunho, então tentativas e avaliações já realizadas nunca mudam.
- **Avaliação por IA como apoio pedagógico.** Cada revisão manual cria uma nova avaliação e preserva o histórico.
- **Seed pelos próprios serviços.** As jornadas de exemplo são produzidas pelas mesmas regras da aplicação, então todos os indicadores derivam de registros reais.
- **Sem cadastro público.** Participantes são cadastrados ou importados pela administração.
- **Gamificação individual.** Conquistas e certificados, sem rankings públicos.

## Limitações conhecidas e próximos passos

- A imagem Docker foi escrita e o modo de produção validado localmente, mas o `docker compose up --build` ainda não foi executado em um ambiente com Docker ativo.
- A geração de cursos roda em segundo plano dentro do próprio processo. Para volumes maiores, o próximo passo é uma fila dedicada.
- O tempo de aprendizagem é estimado por heartbeats a cada minuto com a aba ativa.
- Próximos passos sugeridos: recuperação de senha por e-mail, multiempresa, relatórios em PDF e testes de carga.
