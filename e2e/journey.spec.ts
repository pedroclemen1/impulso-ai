import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * Jornada completa no navegador: o administrador cadastra um participante, que faz o questionário,
 * realiza a primeira aula com feedback e conclui a aula. Por fim, o administrador acompanha o progresso.
 */
const ADMIN = { email: process.env.E2E_ADMIN_EMAIL ?? 'admin@impulso.ai', password: process.env.E2E_ADMIN_PASSWORD ?? 'Impulso@2026' };
const RUN = Date.now();
const STUDENT = { name: `Rafaela Teste ${RUN}`, email: `rafaela.${RUN}@impulso.ai`, password: 'Aluno2026x' };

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
  await expect(adminPage).toHaveURL(/\/admin$/);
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

test('2. participante responde ao questionário e recebe a trilha', async ({ browser }) => {
  studentPage = await newPage(browser);
  await login(studentPage, STUDENT.email, STUDENT.password);
  await expect(studentPage).toHaveURL(/\/inicio$/);

  for (const label of ['Já testei algumas vezes', 'Para tirar dúvidas ou revisar textos', 'Escrevo pedidos curtos e diretos', 'Normalmente uso como veio']) {
    await studentPage.getByLabel(label).check();
  }
  await studentPage.getByLabel('Seu cargo (opcional)').fill('Analista de Recrutamento');
  await studentPage.getByRole('button', { name: 'Ver minha trilha' }).click();

  await expect(studentPage.getByRole('heading', { name: 'Sua trilha está pronta' })).toBeVisible();
  await expect(studentPage.getByRole('heading', { name: 'Trilha essencial' })).toBeVisible();
  await studentPage.getByRole('button', { name: 'Começar o curso' }).click();
  await expect(studentPage).toHaveURL(/\/curso$/);
  await expect(studentPage.getByText('0 de 10 aulas concluídas')).toBeVisible();
});

test('3. participante faz a primeira aula, recebe feedback e conclui', async () => {
  await studentPage.getByRole('link', { name: 'Começar a primeira aula' }).click();
  await expect(studentPage).toHaveURL(/\/curso\/aulas\/fundamentos-ia$/);
  for (const section of ['Explicação', 'Exemplo no RH', 'Estudo de caso', 'Exercício prático', 'Feedback']) {
    await expect(studentPage.getByRole('heading', { name: section, exact: true })).toBeVisible();
  }
  await expect(studentPage.getByText('Para começar')).toBeVisible();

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
  await expect(studentPage.getByText('de 100')).toBeVisible();
  await expect(studentPage.getByText('O que melhorar').or(studentPage.getByText('O que funcionou')).first()).toBeVisible();
  await expect(studentPage.getByText('Ver uma resposta de referência')).toBeVisible();

  await studentPage.getByRole('button', { name: 'Concluir aula' }).click();
  await expect(studentPage).toHaveURL(/\/curso\/aulas\/primeiros-passos$/);
  await studentPage.getByRole('link', { name: 'Voltar ao curso' }).click();
  await expect(studentPage.getByText('1 de 10 aulas concluídas')).toBeVisible();
});

test('4. administrador acompanha o progresso e os acessos são isolados', async () => {
  await adminPage.reload();
  await adminPage.getByRole('link', { name: STUDENT.name }).click();
  await expect(adminPage.getByRole('heading', { name: STUDENT.name })).toBeVisible();
  await expect(adminPage.getByText('Trilha essencial')).toBeVisible();
  await expect(adminPage.getByText('1 de 10 aulas concluídas')).toBeVisible();

  // O participante não acessa a administração (redirecionado no frontend, 403 na API).
  await studentPage.goto('/admin');
  await expect(studentPage).toHaveURL(/\/curso$/);
  const res = await studentPage.request.get('/api/admin/participants');
  expect(res.status()).toBe(403);
});
