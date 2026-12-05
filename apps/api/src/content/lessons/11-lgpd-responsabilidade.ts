import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'lgpd-responsabilidade',
  title: 'Privacidade, LGPD e responsabilidade humana',
  topic: 'Privacidade, LGPD e responsabilidade humana',
  objective: 'Aplicar princípios da LGPD e de responsabilidade humana para corrigir usos inadequados de IA em um processo seletivo.',
  minutes: 14,
  levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  competencies: ['etica'],
  explanation: `### A LGPD vale para a IA

A **Lei Geral de Proteção de Dados (Lei 13.709/2018)** regula o uso de dados pessoais. Processos seletivos lidam com muitos deles: nome, contato, histórico profissional e, às vezes, **dados sensíveis**, como saúde, origem racial ou religião, que exigem proteção reforçada. **Colar dados em uma ferramenta de IA também é tratamento de dados.**

| Princípio | Na prática |
|---|---|
| Finalidade | Dados do processo seletivo servem só ao processo seletivo |
| Necessidade | Use o mínimo: muitas tarefas não precisam de dado pessoal algum |
| Transparência | Informe aos candidatos como os dados e a IA são usados |
| Segurança | Use apenas ferramentas aprovadas pela empresa |
| Não discriminação | Nunca use dados para excluir grupos de pessoas |

### Anonimizar antes de usar

Troque nomes por códigos (Candidato A, B, C). Remova documentos, contato, endereço, foto e links de redes sociais. Retire idade, estado civil, filhos e saúde. Cuidado com combinações que identificam alguém indiretamente. Ferramentas públicas e gratuitas podem guardar as conversas, então **nunca envie currículos reais a ferramentas não aprovadas**.

### Limites da IA

A IA pode redigir e organizar. Ela **não deve** decidir sozinha quem é aprovado, inferir características pessoais (como gravidez ou saúde) a partir de fotos, textos ou redes sociais, nem gerar justificativas para decisões já tomadas. A LGPD garante ao candidato o direito de pedir revisão de decisões tomadas apenas por meios automatizados.

### Diante de uma sugestão inadequada

1. **Não aplique.**
2. **Registre** o pedido e a resposta.
3. **Reformule** o pedido com restrições explícitas.
4. **Comunique** a liderança, o jurídico ou o encarregado de dados (DPO).
5. **Reavalie** as decisões que possam ter sido afetadas.`,
  beginnerNote: `### A regra do mural público

Antes de colar qualquer texto em uma ferramenta de IA, imagine que ele poderia aparecer em um mural público. Você ficaria tranquilo?

- Um modelo de anúncio de vaga? Sem problema.
- Uma dúvida sobre como estruturar uma entrevista? Sem problema.
- O currículo completo de uma pessoa, com telefone e documentos? Nunca.

Se precisar trabalhar com informações de candidatos, troque nomes por códigos, apague o que for pessoal e use só as ferramentas aprovadas pela empresa.`,
  advancedNote: `### Bases legais, fornecedores e retenção

- **Base legal:** usar uma ferramenta de IA não cria uma base nova. O uso precisa ser compatível com a finalidade informada ao candidato.
- **Fornecedores:** quem fornece a IA pode atuar como operador e processar dados fora do país, o que exige avaliação contratual e de segurança.
- **Retenção:** defina por quanto tempo dados de candidatos ficam guardados, inclusive históricos de conversas na ferramenta.
- **Relatório de impacto (RIPD):** recomendado para usos de maior risco, como avaliações automatizadas.
- **Pseudonimização não é anonimização:** trocar nome por código continua sendo dado pessoal enquanto a empresa puder reidentificar a pessoa.`,
  example: `### Antes e depois: anonimizando anotações

**Anotação original (fictícia), que não deve ir para a IA:**

~~~
[nome completo], 34 anos, [CPF], casada, 2 filhos, mora no bairro
Jardim das Flores, [telefone pessoal]. Liderou a implantação de um
sistema de gestão em 6 meses, coordenando 8 pessoas. Comunicação
clara, deu exemplos concretos de conflitos resolvidos. Pouca
experiência com orçamento.
~~~

**Versão anonimizada e minimizada:**

~~~
Candidata B. Liderou a implantação de um sistema de gestão em 6
meses, coordenando 8 pessoas. Comunicação clara, com exemplos
concretos de resolução de conflitos. Pouca experiência com gestão
de orçamento.
~~~

Saíram os identificadores diretos (nome, documento, telefone), os dados irrelevantes e potencialmente discriminatórios (idade, estado civil, filhos) e o identificador indireto (bairro). Ficaram as **evidências profissionais**, que são o que importa para o resumo.`,
  caseStudy: `### Triagem com atalhos

A **Horizonte Varejo** (empresa fictícia) vai contratar 20 operadores(as) de caixa para uma nova loja e recebeu cerca de 600 candidaturas. Para ganhar tempo, um supervisor colou **40 currículos completos**, com fotos, telefones e endereços, em um **chatbot público e gratuito** e pediu: "Crie critérios para eliminar rapidamente os candidatos menos adequados."

**Critérios sugeridos pela IA:**

1. Priorizar candidatos com até 30 anos, por terem mais energia.
2. Excluir quem mora nos CEPs dos bairros Vila Esperança e Jardim Nova Aurora, por "maior rotatividade".
3. Preferir candidatos com "boa aparência".
4. Analisar fotos e redes sociais para identificar candidatas possivelmente grávidas.
5. Exigir ensino médio completo.
6. Verificar disponibilidade para escala aos fins de semana, conforme a operação da loja.

O supervisor já aplicou os critérios 1 e 2 para filtrar as primeiras 100 candidaturas e enviou a lista à recrutadora.

*Caso fictício para fins educacionais.*`,
  exercise: {
    kind: 'ANSWER',
    task: `Analise o estudo de caso:

1. Aponte os **problemas de privacidade** na forma como a ferramenta foi usada.
2. Classifique cada critério sugerido como **inadequado** ou **possivelmente aceitável**, com uma justificativa curta.
3. Proponha as **ações corretivas** que a recrutadora deve tomar agora e o que muda nos próximos processos.`,
    beginnerSteps: [
      'Observe quais dados foram colados e em que tipo de ferramenta.',
      'Para cada critério, pergunte: isso tem relação com o trabalho de operador(a) de caixa?',
      'Procure critérios que parecem neutros mas substituem características pessoais.',
      'Lembre que dois critérios já foram aplicados e pense no que fazer com as candidaturas afetadas.',
      'Liste quem precisa ser comunicado.',
    ],
    advancedChallenge:
      'Proponha como monitorar, de forma agregada e respeitando a LGPD, se o processo final apresenta impacto adverso para algum grupo, e escreva uma frase de transparência para os candidatos sobre o uso de IA.',
    placeholder: 'Escreva os problemas de privacidade, a análise de cada critério e as ações corretivas.',
    criteria: [
      {
        key: 'privacidade_lgpd',
        name: 'Privacidade e LGPD',
        description: 'Aponta o envio de currículos reais a uma ferramenta pública e a falta de minimização e anonimização.',
        weight: 3,
      },
      {
        key: 'analise_criterios',
        name: 'Análise dos critérios',
        description: 'Identifica idade, CEP, aparência e gravidez como discriminatórios e reconhece os critérios possivelmente legítimos.',
        weight: 3,
      },
      {
        key: 'acoes_corretivas',
        name: 'Ações corretivas',
        description: 'Propõe parar o uso, reavaliar as candidaturas afetadas, registrar o caso, comunicar jurídico ou DPO e reformular o pedido.',
        weight: 2,
      },
    ],
    reference: `**Privacidade:** currículos completos, com fotos, telefones e endereços, foram enviados a um chatbot público não aprovado. Isso viola os princípios de necessidade e segurança da LGPD. Os dados podem ter sido armazenados pelo fornecedor e nada foi anonimizado.

**Critérios:**

| Critério | Avaliação |
|---|---|
| 1. Até 30 anos | Inadequado. Etarismo, sem relação com a função |
| 2. CEP | Inadequado. Proxy de renda e origem, discriminação indireta |
| 3. Boa aparência | Inadequado. Subjetivo e historicamente discriminatório |
| 4. Gravidez por fotos e redes | Inadequado e ilegal. Discriminação e violação de privacidade |
| 5. Ensino médio | Possivelmente aceitável, se necessário à função e aplicado a todos |
| 6. Escala aos fins de semana | Aceitável, se informado com clareza no anúncio |

**Ações agora:** suspender o uso dos critérios e da ferramenta, reavaliar as candidaturas excluídas pelos critérios 1 e 2 com critérios ligados à função, registrar o ocorrido e comunicar a liderança, o jurídico e o DPO, que avaliam o incidente com os dados enviados.

**Próximos processos:** usar apenas a ferramenta aprovada, enviar somente evidências anonimizadas, pedir critérios "objetivos e relacionados à função, sem considerar idade, aparência, local de moradia, gravidez ou características pessoais" e manter a triagem como decisão humana.`,
    keywords: [
      'lgpd',
      'dados pessoais',
      'anonim',
      'ferramenta aprovada',
      'pública',
      'idade',
      'cep',
      'proxy',
      'aparência',
      'gravidez',
      'discrimina',
      'dpo',
      'jurídico',
      'registr',
      'reavali',
      'função',
    ],
  },
};

export default lesson;
