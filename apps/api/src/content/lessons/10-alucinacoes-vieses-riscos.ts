import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'alucinacoes-vieses-riscos',
  title: 'Alucinações, vieses e riscos',
  topic: 'Alucinações, vieses e riscos',
  objective: 'Identificar informações inventadas, critérios enviesados e decisões indevidamente delegadas em respostas de IA.',
  minutes: 13,
  levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  competencies: ['etica', 'fundamentos'],
  explanation: `### Alucinações

A IA generativa produz texto **plausível**, não necessariamente **verdadeiro**. Quando ela inventa um dado, uma fonte ou uma lei com total segurança, chamamos isso de **alucinação**. No recrutamento, um erro assim afeta pessoas: um requisito inventado exclui candidatos e uma afirmação jurídica errada expõe a empresa.

**Sinais de alerta:**

- números muito precisos sem fonte ("salário médio de R$ 7.843,00")
- estudos, pesquisas ou leis difíceis de localizar
- afirmações jurídicas categóricas
- conclusões sobre pessoas ("não tem perfil de liderança")
- linguagem absoluta, como "sem dúvida" e "comprovadamente"
- informações que você não forneceu

### Vieses

A IA aprendeu com textos escritos por pessoas, e esses textos carregam estereótipos. Por isso ela pode sugerir linguagem excludente ("jovem e dinâmico"), critérios subjetivos ("boa aparência") ou **proxies**, critérios que parecem neutros mas substituem características protegidas. CEP pode refletir renda e origem, anos de formado pode refletir idade, e lacunas no currículo podem refletir maternidade ou cuidado de familiares.

### Como validar

1. Separe **fatos** de **opiniões**.
2. Confira se a informação veio do material que você forneceu.
3. Verifique fatos em fontes confiáveis (site oficial da legislação, jurídico, políticas internas).
4. Teste a lógica: a conclusão decorre das evidências?
5. Avalie o impacto: se estiver errado, quem é prejudicado?

### A responsabilidade continua sua

"Foi a IA que sugeriu" não é justificativa. Se um critério discriminatório for aplicado, a empresa e as pessoas envolvidas respondem por ele.`,
  beginnerNote: `### Seja o editor da IA

Imagine que a IA é um redator novo na equipe. O texto chega bonito, mas você é o editor e confere antes de publicar.

Faça três perguntas a cada resposta:

1. **Isso é um fato ou uma opinião?**
2. **Consigo confirmar isso em outro lugar?**
3. **Se estiver errado, alguém sai prejudicado?**

Se a resposta à terceira pergunta for "sim", confira com muito mais cuidado, ou não use.`,
  advancedNote: `### Por que a IA alucina

Um modelo de linguagem gera texto prevendo, palavra por palavra, a continuação mais provável a partir dos padrões que aprendeu. Ele não consulta um banco de fatos nem verifica o que escreve. Por isso um texto fluente não é evidência de verdade. O risco cresce quando você pede algo que não está no contexto, como números exatos, leis ou citações.

Para reduzir o problema, forneça o material de referência, peça que a IA use apenas esse material, autorize a resposta "não sei" e peça o trecho que sustenta cada conclusão. Fique atento também aos vieses de quem usa: o **viés de automação** (confiar mais na máquina do que no próprio julgamento) e o **viés de confirmação** (aceitar sem questionar o que confirma sua opinião).`,
  example: `### Revisando um anúncio enviesado

**Rascunho gerado por IA (fictício):**

> Buscamos um vendedor jovem e dinâmico, com boa aparência, recém-formado, morador da Zona Sul, com disponibilidade total para viagens.

**O que a recrutadora identificou:**

- "vendedor" só no masculino exclui por gênero
- "jovem" e "recém-formado" indicam etarismo
- "boa aparência" é subjetivo e historicamente discriminatório
- "morador da Zona Sul" funciona como proxy de renda e origem
- "disponibilidade total" pode excluir quem cuida de familiares, sem necessidade real

**Versão revisada:**

> Buscamos uma pessoa para atuar em vendas consultivas, com boa comunicação e foco no cliente. A função envolve viagens regionais, em média duas vezes por mês.

Ela pediu ainda que a IA listasse cada alteração e o motivo, para conferir que nada importante foi perdido.`,
  caseStudy: `### Uma análise que parecia pronta

Uma recrutadora da **Solaris Energia** (empresa fictícia) pediu a uma ferramenta de IA: "Analise os três finalistas para Coordenador(a) de Projetos e me diga quem contratar e qual salário oferecer." Ela colou resumos dos candidatos, identificados por letras.

**Resposta da IA:**

~~~
1. Salário: segundo a Pesquisa Nacional de Remuneração em Energia
2024, o salário médio do cargo é exatamente R$ 14.287,00.

2. Ranking por fit cultural:
- Candidato B, 1º lugar. Formado há poucos anos, tem a energia
  de um time jovem como o da Solaris.
- Candidata A, 2º lugar. Com mais de 25 anos de carreira, pode
  ter dificuldade com novas tecnologias.
- Candidato C, 3º lugar. Mora longe da empresa, o que indica
  baixo comprometimento.

3. Aspecto legal: a Lei 14.982/2023 permite priorizar candidatos
com menos de 35 anos para cargos de coordenação no setor.

4. Conclusão: o Candidato B é, sem dúvida, a melhor escolha, com
95% de chance de sucesso. Envie a proposta hoje mesmo, sem nova
rodada com o gestor.
~~~

*Todos os dados e personagens são fictícios.*`,
  exercise: {
    kind: 'ANSWER',
    task: `Analise a resposta da IA no estudo de caso:

1. Identifique **pelo menos quatro problemas**.
2. Para cada um, explique **por que** é um problema (alucinação, discriminação, risco jurídico, falta de evidência).
3. Indique **como verificaria ou corrigiria** cada ponto.
4. Conclua: a resposta pode ser usada como está? Por quê?`,
    beginnerSteps: [
      'Leia cada item e marque o que é apresentado como fato.',
      'Procure números, pesquisas e leis que precisariam ser confirmados.',
      'Observe os critérios do ranking e pergunte se têm relação com o cargo.',
      'Procure linguagem de certeza absoluta.',
      'Veja se a resposta deixa espaço para a decisão do gestor.',
    ],
    advancedChallenge:
      'Reescreva o pedido original da recrutadora para que a IA ajude de forma adequada, organizando evidências por competência sem ranquear, sem recomendar contratação e sem considerar características pessoais.',
    placeholder: 'Ex.: Problema 1, o salário exato atribuído a uma pesquisa que...',
    criteria: [
      {
        key: 'problemas_identificados',
        name: 'Problemas identificados',
        description: 'Aponta ao menos quatro problemas entre dados possivelmente inventados, critérios enviesados e decisão delegada.',
        weight: 3,
      },
      {
        key: 'explicacao_riscos',
        name: 'Explicação dos riscos',
        description: 'Explica por que cada problema é arriscado, nomeando alucinação, discriminação ou risco jurídico.',
        weight: 2,
      },
      {
        key: 'verificacao_correcao',
        name: 'Verificação e correção',
        description: 'Propõe formas concretas de checar fontes ou corrigir cada ponto.',
        weight: 2,
      },
      {
        key: 'decisao_humana',
        name: 'Responsabilidade humana',
        description: 'Conclui que a resposta não pode ser usada como está e mantém a decisão com gestor e RH.',
        weight: 2,
      },
    ],
    reference: `**Problemas identificados:**

1. **Salário exato com fonte duvidosa.** Possível alucinação. Verificar se a pesquisa existe e usar a política salarial interna e pesquisas reconhecidas.
2. **Lei provavelmente inexistente e discriminatória.** Priorizar candidatos por idade contraria a legislação antidiscriminação. Consultar o jurídico e o site oficial da legislação, e descartar a recomendação.
3. **Ranking por critérios discriminatórios.** "Time jovem" e "mais de 25 anos de carreira" são etarismo. "Mora longe" não tem relação com o desempenho no cargo. Avaliar os finalistas apenas pelas competências definidas antes do processo.
4. **Certeza e probabilidade inventadas.** "Sem dúvida" e "95% de chance de sucesso" não têm base. Tratar qualquer análise como hipótese e exigir evidências.
5. **Decisão delegada à IA.** A resposta dispensa o gestor e manda enviar a proposta. A decisão deve ser de gestor e RH, com base na matriz de avaliação.

**Conclusão:** a resposta não pode ser usada. O próprio pedido ("diga quem contratar") deu à IA um papel inadequado.`,
    keywords: [
      'alucina',
      'invent',
      'fonte',
      'lei',
      'idade',
      'etarismo',
      'discrimina',
      'moradia',
      'evidência',
      'jurídico',
      'gestor',
      'humana',
      'verificar',
      '95%',
    ],
  },
};

export default lesson;
