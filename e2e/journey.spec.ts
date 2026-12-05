import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * Jornada completa no navegador: o administrador cadastra um participante, que faz o nivelamento, chega
 * ao painel, faz a primeira aula com feedback e desbloqueia conquistas. O administrador vê a visão completa
 * da pessoa e cria, publica e exclui um curso pelo editor. Por fim, uma nova pessoa cria a própria conta.
 */
const ADMIN = { email: process.env.E2E_ADMIN_EMAIL ?? 'admin@impulso.ai', password: process.env.E2E_ADMIN_PASSWORD ?? 'Impulso@2026' };
const RUN = Date.now();
const STUDENT = { name: `Rafaela Teste ${RUN}`, email: `rafaela.${RUN}@impulso.ai`, password: 'Aluno2026x' };
const COURSE_TITLE = `Curso E2E ${RUN}`;
const DEFAULT_COURSE = 'IA na prática para RH e recrutamento';

test.describe.configure({ mode: 'serial' });

let adminPage: Page;
let studentPage: Page;

async function login(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

const newPage = async (browser: Browser) => (await browser.newContext()).newPage();

test('1. administrador cadastra um participante', async ({ browser }) => {
  adminPage = await newPage(browser);
  await login(adminPage, ADMIN.email, ADMIN.password);
  await expect(adminPage).toHaveURL(/\/admin\/participantes$/);
  await expect(adminPage.getByRole('heading', { name: 'Participantes' })).toBeVisible();

  await adminPage.getByRole('button', { name: 'Novo participante' }).click();
  const dialog = adminPage.getByRole('dialog', { name: 'Novo participante' });
  await dialog.getByLabel('Nome completo').fill(STUDENT.name);
  await dialog.getByLabel('E-mail').fill(STUDENT.email);
  await dialog.getByLabel('Senha inicial').fill(STUDENT.password);
  await dialog.getByRole('button', { name: 'Criar conta' }).click();
  await expect(dialog.getByText(`Conta criada para ${STUDENT.email}`)).toBeVisible();
  await adminPage.keyboard.press('Escape');
  await expect(adminPage.getByRole('link', { name: STUDENT.name })).toBeVisible();
});

test('2. participante faz o nivelamento e chega ao painel', async ({ browser }) => {
  studentPage = await newPage(browser);
  await login(studentPage, STUDENT.email, STUDENT.password);
  await expect(studentPage).toHaveURL(/\/inicio$/);

  for (const label of ['Já testei algumas vezes', 'Para tirar dúvidas ou revisar textos', 'Escrevo pedidos curtos e diretos', 'Normalmente uso como veio']) {
    await studentPage.getByLabel(label).check();
  }
  await studentPage.getByLabel('Seu cargo (opcional)').fill('Analista de Recrutamento');
  await studentPage.getByRole('button', { name: 'Ver meu nível' }).click();

  await expect(studentPage.getByRole('heading', { name: 'Seu nível está definido' })).toBeVisible();
  await expect(studentPage.getByRole('heading', { name: 'Trilha essencial' })).toBeVisible();
  await studentPage.getByRole('button', { name: 'Ir para o meu painel' }).click();
  await expect(studentPage).toHaveURL(/\/painel$/);
  await expect(studentPage.getByRole('heading', { name: /Rafaela!$/ })).toBeVisible();
  await expect(studentPage.getByText('Comece seu primeiro curso')).toBeVisible();
  await expect(studentPage.getByRole('heading', { name: 'Sua atividade' })).toBeVisible();
  await expect(studentPage.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Minhas conquistas' })).toBeVisible();
});

test('3. participante faz a primeira aula, recebe feedback e conclui', async () => {
  await studentPage.getByRole('link', { name: 'Começar' }).click();
  await expect(studentPage).toHaveURL(/\/cursos\/ia-para-rh\/aulas\/fundamentos-ia$/);
  for (const section of ['Explicação', 'Exemplo no RH', 'Estudo de caso', 'Exercício prático', 'Feedback']) {
    await expect(studentPage.getByRole('heading', { name: section, exact: true })).toBeVisible();
  }
  await expect(studentPage.getByText('Para começar')).toBeVisible();
  await expect(studentPage.getByRole('link', { name: 'Fundamentos de IA' })).toBeVisible();

  await studentPage.getByLabel('Sua resposta').fill(
    [
      '1. Triagem inicial: a IA resume currículos fictícios por requisito, com revisão humana de cada resumo.',
      '2. Descrição de vaga: a IA gera um rascunho com linguagem inclusiva, revisado pela gestora.',
      '3. Mensagens a candidatos: a IA sugere textos de retorno, que reviso antes de enviar.',
      'Não delego a escolha dos finalistas, que é uma decisão humana.',
      'Limitação: a IA pode inventar informações (alucinação), então verifico os fatos.',
    ].join('\n'),
  );
  await studentPage.getByRole('button', { name: 'Enviar e receber feedback' }).click();
  await expect(studentPage.getByRole('status').filter({ hasText: 'Avaliando cada critério da aula' })).toBeVisible();
  await expect(studentPage.getByText('de 100')).toBeVisible();
  await expect(studentPage.getByText('4 de 5 envios disponíveis nesta hora', { exact: false })).toBeVisible();
  await expect(studentPage.getByText(/indisponível|simplificado/)).toHaveCount(0);
  await expect(studentPage.getByText('O que melhorar').or(studentPage.getByText('O que funcionou')).first()).toBeVisible();
  await expect(studentPage.getByText('Ver uma resposta de referência')).toBeVisible();

  await studentPage.getByRole('button', { name: 'Concluir aula' }).click();
  await expect(studentPage).toHaveURL(/\/cursos\/ia-para-rh\/aulas\/primeiros-passos$/);
  await studentPage.getByRole('link', { name: DEFAULT_COURSE }).click();
  await expect(studentPage.getByText('1 de 10 aulas concluídas')).toBeVisible();
});

test('4. painel, competências e conquistas refletem a atividade', async () => {
  const nav = studentPage.getByRole('navigation', { name: 'Menu principal' });
  await nav.getByRole('link', { name: 'Painel' }).click();
  await expect(studentPage.getByText('Continue de onde parou')).toBeVisible();
  await expect(studentPage.getByText('1 envio nos últimos 12 meses', { exact: false })).toBeVisible();
  await expect(studentPage.getByRole('img', { name: /Quadro de atividade: 1 envio/ })).toBeVisible();

  await nav.getByRole('link', { name: 'Competências' }).click();
  await expect(studentPage.getByRole('heading', { name: 'Competências', level: 1 })).toBeVisible();
  await expect(studentPage.getByRole('img', { name: /Radar de competências/ })).toBeVisible();
  // Trilha iniciante: três aulas desenvolvem Fundamentos de IA e uma delas já foi concluída.
  await expect(studentPage.getByText(/^1 de 3 aulas concluídas/)).toBeVisible();

  await nav.getByRole('link', { name: 'Minhas conquistas' }).click();
  await expect(studentPage.getByRole('heading', { name: 'Minhas conquistas' })).toBeVisible();
  const earned = studentPage.getByRole('region', { name: 'Conquistadas' });
  for (const title of ['Primeiros passos', 'Mão na massa', 'Primeira aula']) await expect(earned.getByText(title, { exact: true })).toBeVisible();
});

test('5. administrador vê a visão completa da pessoa e os acessos são isolados', async () => {
  await adminPage.reload();
  await adminPage.getByRole('link', { name: STUDENT.name }).click();
  await expect(adminPage.getByRole('heading', { name: STUDENT.name })).toBeVisible();
  await expect(adminPage.getByRole('heading', { name: 'Questionário de nivelamento' })).toBeVisible();
  await expect(adminPage.getByText('Já testei algumas vezes')).toBeVisible();
  await expect(adminPage.getByRole('img', { name: /Quadro de atividade/ })).toBeVisible();
  await expect(adminPage.getByText(/1 de 10 aulas concluídas/)).toBeVisible();
  await adminPage.getByText('Ver envios').first().click();
  await expect(adminPage.getByText(/Envio 1 ·/)).toBeVisible();
  await expect(adminPage.getByText('Triagem inicial: a IA resume', { exact: false })).toBeVisible();

  // O participante não acessa a administração (redirecionado no frontend, 403 na API).
  await studentPage.goto('/admin');
  await expect(studentPage).toHaveURL(/\/painel$/);
  const res = await studentPage.request.get('/api/admin/participants');
  expect(res.status()).toBe(403);
});

test('6. administrador cria, publica e exclui um curso pelo editor', async () => {
  await adminPage.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Cursos' }).click();
  await expect(adminPage).toHaveURL(/\/admin\/cursos$/);
  await adminPage.getByRole('button', { name: 'Novo curso' }).click();
  const dialog = adminPage.getByRole('dialog', { name: 'Novo curso' });
  await dialog.getByLabel('Título').fill(COURSE_TITLE);
  await dialog.getByLabel('Descrição').fill('Curso criado pelo teste de ponta a ponta.');
  await dialog.getByRole('button', { name: 'Criar curso' }).click();
  await expect(adminPage.getByRole('heading', { name: COURSE_TITLE })).toBeVisible();

  await adminPage.getByRole('link', { name: 'Nova aula' }).click();
  await adminPage.getByLabel('Título', { exact: true }).fill('Aula criada no editor');
  await adminPage.getByLabel('Objetivo').fill('Praticar um prompt simples de triagem.');
  await adminPage.getByLabel('Elaboração de prompts').check();
  await adminPage.getByLabel('Explicação', { exact: true }).fill('A IA ajuda a organizar a triagem, mas a decisão é humana.');
  await adminPage.getByLabel('Exemplo', { exact: true }).fill('Uma analista organiza requisitos de uma vaga fictícia.');
  await adminPage.getByLabel('Estudo de caso', { exact: true }).fill('A empresa fictícia Aurora recebeu 30 currículos.');
  await adminPage.getByLabel('Enunciado').fill('Escreva um prompt para organizar a triagem.');
  await adminPage.getByLabel('Critério 1', { exact: true }).fill('Clareza');
  await adminPage.getByLabel('O que é observado').fill('O prompt diz o que a IA deve entregar.');
  await adminPage.getByLabel('Resposta de referência').fill('Você é um assistente de RH. Organize os requisitos em uma tabela.');
  await adminPage.getByRole('button', { name: 'Criar aula' }).click();
  await expect(adminPage.getByRole('link', { name: 'Aula criada no editor', exact: true })).toBeVisible();

  await adminPage.getByRole('button', { name: 'Publicar curso' }).click();
  await expect(adminPage.getByText('Curso publicado.', { exact: false })).toBeVisible();
  await studentPage.goto('/cursos');
  await expect(studentPage.getByRole('heading', { name: COURSE_TITLE })).toBeVisible();

  await adminPage.getByRole('button', { name: 'Excluir curso' }).click();
  await adminPage.getByRole('dialog', { name: 'Excluir curso' }).getByRole('button', { name: 'Excluir curso' }).click();
  await expect(adminPage).toHaveURL(/\/admin\/cursos$/);
  await expect(adminPage.getByRole('link', { name: COURSE_TITLE })).toHaveCount(0);
  await studentPage.reload();
  await expect(studentPage.getByRole('heading', { name: COURSE_TITLE })).toHaveCount(0);
});

test('7. uma pessoa cria a própria conta e vai direto ao questionário', async ({ browser }) => {
  const page = await newPage(browser);
  await page.goto('/login');
  await page.getByRole('link', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL(/\/cadastro$/);
  await page.getByLabel('Nome completo').fill(`Caio Cadastro ${RUN}`);
  await page.getByLabel('E-mail').fill(`caio.${RUN}@impulso.ai`);
  await page.getByLabel('Senha', { exact: true }).fill('Caio2026x');
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL(/\/inicio$/);
  await expect(page.getByLabel('Já testei algumas vezes')).toBeVisible();
});
