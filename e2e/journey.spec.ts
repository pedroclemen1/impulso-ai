import { expect, test, type APIRequestContext, type Browser, type Page } from '@playwright/test';

const ADMIN = { email: process.env.E2E_ADMIN_EMAIL ?? 'admin@impulso.ai', password: process.env.E2E_ADMIN_PASSWORD ?? 'Impulso@2026' };
const RUN = Date.now();
const STUDENT = { name: `Rafaela Teste ${RUN}`, email: `rafaela.${RUN}@impulso.ai`, password: 'Aluno@2026' };
const TOPIC = `Triagem de currículos com IA ${RUN}`;
const H = { 'x-requested-with': 'XMLHttpRequest' };

test.describe.configure({ mode: 'serial' });

let courseId = '';
let adminPage: Page;
let studentPage: Page;

async function login(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function newPage(browser: Browser) {
  const ctx = await browser.newContext();
  return ctx.newPage();
}

const json = async <T>(r: Awaited<ReturnType<APIRequestContext['get']>>) => {
  expect(r.ok(), await r.text()).toBeTruthy();
  return ((await r.json()) as { data: T }).data;
};

/** Responde um questionário passo a passo (diagnóstico) escolhendo a primeira alternativa de cada questão. */
async function answerQuizUI(page: Page, submitLabel: string) {
  for (let i = 0; i < 40; i++) {
    const open = page.getByLabel('Resposta aberta');
    if (await open.isVisible()) await open.fill('Atuo com triagem e entrevistas, com alto volume de vagas.');
    else {
      const option = page.locator('main [role="radio"], main [role="checkbox"]').first();
      await option.click();
    }
    const submit = page.getByRole('button', { name: submitLabel });
    if (await submit.isVisible()) {
      await submit.click();
      return;
    }
    await page.getByRole('button', { name: /^(Próxima|Pular)/ }).click();
  }
  throw new Error('Questionário não terminou');
}

test('1. administrador entra, gera um curso com IA, revisa e publica', async ({ browser }) => {
  adminPage = await newPage(browser);
  await login(adminPage, ADMIN.email, ADMIN.password);
  await expect(adminPage).toHaveURL(/\/admin\/dashboard/);

  await adminPage.goto('/admin/courses/generate');
  await adminPage.getByLabel('Tema do curso').fill(TOPIC);
  await adminPage.getByLabel('Público-alvo').fill('Analistas de recrutamento com pouca experiência em IA');
  await adminPage.getByLabel('Objetivos de aprendizagem').fill('Usar IA na triagem de currículos e validar resultados');
  await adminPage.getByLabel('Quantidade de módulos').fill('1');
  await adminPage.getByRole('button', { name: /Gerar rascunho/ }).click();

  await adminPage.getByRole('link', { name: /Revisar no editor/ }).click({ timeout: 60_000 });
  await expect(adminPage).toHaveURL(/\/admin\/courses\/.+\/edit/);
  courseId = adminPage.url().split('/courses/')[1].split('/')[0];

  // O curso gerado nasce como rascunho e só é publicado por ação explícita do administrador.
  const before = await json<{ course: { status: string } }>(await adminPage.request.get(`/api/courses/${courseId}`));
  expect(before.course.status).toBe('DRAFT');
  await adminPage.getByRole('button', { name: /Publicar/ }).first().click();
  await adminPage.getByRole('alertdialog').getByRole('button', { name: 'Publicar' }).click();
  await expect.poll(async () => (await json<{ course: { status: string } }>(await adminPage.request.get(`/api/courses/${courseId}`))).course.status).toBe('PUBLISHED');
});

test('2. administrador cadastra e aloca um participante', async () => {
  await adminPage.goto('/admin/users');
  await adminPage.getByRole('button', { name: /Cadastrar usuário/ }).click();
  const dialog = adminPage.getByRole('dialog');
  await dialog.getByLabel('Nome completo').fill(STUDENT.name);
  await dialog.getByLabel('E-mail').fill(STUDENT.email);
  await dialog.getByLabel('Senha inicial').fill(STUDENT.password);
  await dialog.getByRole('button', { name: /^Cadastrar$/ }).click();
  await expect(adminPage.getByText(STUDENT.email)).toBeVisible();

  const users = await json<{ id: string; email: string }[]>(await adminPage.request.get(`/api/users?search=${encodeURIComponent(STUDENT.email)}`));
  const res = await json<{ created: number }>(await adminPage.request.post('/api/enrollments', { headers: H, data: { courseId, userIds: [users[0].id] } }));
  expect(res.created).toBe(1);
});

test('3. participante entra, faz o diagnóstico e recebe a trilha personalizada', async ({ browser }) => {
  studentPage = await newPage(browser);
  await login(studentPage, STUDENT.email, STUDENT.password);
  await expect(studentPage).toHaveURL(/\/app\/dashboard/);
  await expect(studentPage.getByText(TOPIC).first()).toBeVisible();

  await studentPage.goto(`/app/courses/${courseId}/diagnostic`);
  await studentPage.getByRole('button', { name: /Começar diagnóstico/ }).click();
  await answerQuizUI(studentPage, 'Concluir diagnóstico');
  await expect(studentPage.getByRole('button', { name: /Começar trilha/ }).or(studentPage.getByRole('link', { name: /Começar trilha/ }))).toBeVisible();
  await expect(studentPage.getByText(/Nível \d/).first()).toBeVisible();
});

test('4. participante realiza a atividade, conversa com o tutor, revisa e consolida', async () => {
  const overview = await json<{ modules: { id: string; lessons: { id: string; activity: { id: string } | null }[] }[] }>(
    await studentPage.request.get(`/api/learning/courses/${courseId}`),
  );
  const mod = overview.modules[0];
  const plain = mod.lessons.find((l) => !l.activity)!;
  const withActivity = mod.lessons.find((l) => l.activity)!;

  // Aula sem atividade concluída pela API, para focar o teste de interface na aula com atividade.
  await json(await studentPage.request.post(`/api/learning/courses/${courseId}/lessons/${plain.id}/consolidate`, { headers: H, data: { reflection: 'Vou aplicar o conteúdo revisando sempre o resultado.' } }));

  await studentPage.goto(`/app/courses/${courseId}/modules/${mod.id}/lessons/${withActivity.id}`);
  await studentPage.getByRole('button', { name: /Próxima etapa/ }).click();
  await studentPage.getByRole('button', { name: /Próxima etapa/ }).click();
  await studentPage.getByLabel('Sua resposta').fill('Eu usaria a IA para ajudar na triagem e depois conferiria o resultado.');
  await studentPage.getByRole('button', { name: /Enviar para o tutor/ }).click();
  await studentPage.getByRole('button', { name: /Refletir com o tutor/ }).click({ timeout: 30_000 });
  await expect(studentPage.getByText(/Para refletir/).first()).toBeVisible();

  await studentPage.getByLabel('Mensagem para o tutor').fill('Como posso deixar minha resposta mais completa?');
  await studentPage.getByRole('button', { name: 'Enviar mensagem' }).click();
  await expect(studentPage.getByText('Como posso deixar minha resposta mais completa?')).toBeVisible();

  await studentPage.getByRole('button', { name: /Revisar resposta/ }).first().click();
  await studentPage
    .getByLabel('Sua resposta')
    .fill(
      'Contexto: vaga fictícia de Analista Administrativo, empresa de médio porte.\n1. Defino o objetivo e o formato de saída.\n2. Peço critérios objetivos.\n3. Valido e reviso o resultado com o gestor, sem dados pessoais (LGPD), verificando vieses e mantendo a supervisão humana.',
    );
  await studentPage.getByRole('button', { name: /Enviar versão revisada/ }).click();
  await expect(studentPage.getByText(/Tentativa 2|tentativa 2/).first()).toBeVisible({ timeout: 30_000 });

  await studentPage.getByRole('button', { name: /Consolidar aprendizagem/ }).first().click();
  await studentPage.locator('#reflection').fill('Vou sempre dar contexto à IA e validar o resultado antes de usar.');
  await studentPage.getByRole('button', { name: /Consolidar e concluir aula/ }).click();
  await expect(studentPage.getByText(/Aula concluída|concluída/i).first()).toBeVisible({ timeout: 30_000 });
});

test('5. participante conclui o curso (avaliações) e recebe o certificado', async () => {
  // Gabarito obtido pela API administrativa para responder as avaliações objetivas.
  const tree = await json<{ version: { assessments: { id: string; kind: string; questions: { id: string; type: string; options: { id: string; isCorrect: boolean }[] }[] }[] } }>(
    await adminPage.request.get(`/api/courses/${courseId}`),
  );
  const answersFor = (a: (typeof tree.version.assessments)[number]) =>
    a.questions.map((q) =>
      q.type === 'LIKERT'
        ? { questionId: q.id, likertValue: 4 }
        : q.type === 'OPEN'
          ? { questionId: q.id, textAnswer: 'Ok' }
          : { questionId: q.id, selectedOptionIds: (q.options.filter((o) => o.isCorrect).length ? q.options.filter((o) => o.isCorrect) : [q.options[0]]).map((o) => o.id) },
    );
  for (const kind of ['MODULE_QUIZ', 'FINAL']) {
    for (const a of tree.version.assessments.filter((x) => x.kind === kind)) {
      await json(await studentPage.request.post(`/api/assessments/${a.id}/attempts`, { headers: H, data: { answers: answersFor(a) } }));
    }
  }
  await studentPage.goto(`/app/courses/${courseId}`);
  await expect(studentPage.getByText(/Ver certificado/).first()).toBeVisible();
  await studentPage.goto('/app/certificates');
  await expect(studentPage.getByText(TOPIC).first()).toBeVisible();
});

test('6. administrador visualiza os indicadores correspondentes', async () => {
  const data = await json<{ kpis: { enrollments: number; completionRate: number; totalActivities: number; tutorInteractions: number } }>(
    await adminPage.request.get(`/api/analytics/overview?courseId=${courseId}`),
  );
  expect(data.kpis.enrollments).toBe(1);
  expect(data.kpis.completionRate).toBe(100);
  expect(data.kpis.totalActivities).toBeGreaterThanOrEqual(2);
  expect(data.kpis.tutorInteractions).toBeGreaterThanOrEqual(1);
  await adminPage.goto(`/admin/courses/${courseId}/analytics`);
  await expect(adminPage.getByText(/Análise/).first()).toBeVisible();
  await expect(adminPage.getByText(/Avaliação/).first()).toBeVisible();
});

test('7. acessos indevidos são bloqueados', async ({ browser }) => {
  await studentPage.goto('/admin/dashboard');
  await expect(studentPage.getByText('Acesso não autorizado')).toBeVisible();
  for (const url of ['/api/users', '/api/analytics/overview', '/api/ai/settings']) {
    expect((await studentPage.request.get(url)).status()).toBe(403);
  }
  const anonymous = await newPage(browser);
  await anonymous.goto('/app/dashboard');
  await expect(anonymous).toHaveURL(/\/login/);
  expect((await anonymous.request.get('/api/learning/dashboard')).status()).toBe(401);
});
