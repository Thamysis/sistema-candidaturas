# Plano de acessibilidade da LunoJob

Meta: WCAG 2.2 nível AA, com avaliação humana e testes com pessoas idosas. A presença de recursos isolados não comprova conformidade.

## Diagnóstico inicial

- Há cadastro, busca de vagas, perfil, envio de candidatura e acompanhamento. O teste automatizado existente cobre a API, não a acessibilidade da interface.
- Há controles de texto e contraste, um menu com `aria-expanded`, um acordeão e integração VLibras. Eles precisam de testes completos; o contraste usa regras globais que podem prejudicar componentes e o widget externo.
- O perfil de candidato tem várias etapas, campos pessoais obrigatórios e salvamento automático. Verificar se CPF e data de nascimento são realmente necessários, se o salvamento funciona com dados incompletos e se o usuário sabe quando ocorreu.
- O botão da candidatura enviava os dados com o nome “Avançar”; foi renomeado. A página ainda informa “Página 2 de 3” sem um fluxo coerente e precisa de revisão.
- O conteúdo inclui imagem ilustrativa do Unsplash, com menção genérica à fonte. Conferir autoria, licença, descrição e link exato; evitar sugerir que a fotografia representa a empresa.
- Há textos pequenos, estilos inline e medidas fixas; a revisão visual, a navegação por teclado e a compatibilidade com leitores de tela permanecem necessárias.

## Fluxo prioritário

1. Buscar vagas por cargo ou localização, com rótulos sempre visíveis e botão de busca.
2. Abrir uma vaga e ler descrição, requisitos e condições de acessibilidade.
3. Entrar ou criar conta de candidato, preservando a vaga escolhida para retorno após autenticação.
4. Preencher apenas dados necessários, com etapas claras, possibilidade de voltar e indicação de salvamento. Currículo opcional deve ser identificado como tal.
5. Revisar dados e confirmar explicitamente o envio. Exibir confirmação persistente com nome da vaga e link para acompanhar a candidatura. Permitir correções antes de enviar e evitar envios duplicados.

## Estrutura sugerida

Manter o servidor existente e organizar gradualmente o front-end em `src/components/` (cabeçalho, ferramentas de acessibilidade, campos, mensagens, acordeão), `src/pages/` (cadastro, vagas, perfil, candidatura, confirmação), `src/styles/` (tokens, componentes, contraste e responsividade), `src/accessibility/` (preferências e foco) e `tests/` (fluxos e acessibilidade). Separar responsabilidades antes de alterar comportamento; configurar o servidor para servir os módulos novos.

## Implementação por etapas

1. **Base visual:** adotar texto de corpo inicial de pelo menos 18 px como meta de projeto, espaçamento confortável e botões com área de toque preferencial de 44 × 44 px ou mais. Medir contraste de texto normal em pelo menos 4,5:1, texto grande em 3:1 e componentes e indicadores de foco em 3:1 contra cores adjacentes. Não depender só de cor para comunicar estado.
2. **Fonte:** usar `rem` para textos e espaçamentos que precisem acompanhar a escala, com `font-size` na raiz controlado por botões A− e A+. Limitar a escala entre 100% e 200%, arredondar incrementos, informar limites e persistir preferência em `localStorage` com tratamento de falha. Revisar textos em `px`, alturas fixas, sobreposição e recorte. Testar 200% sem perda de conteúdo ou funções, inclusive formulários e menus.
3. **Contraste:** substituir o seletor universal atual por tokens semânticos para fundo, texto, borda, foco, links, campos e estados. Alternar uma classe na raiz com botão nativo e `aria-pressed`; salvar preferência e respeitar `forced-colors`. Medir cada combinação nos dois temas, inclusive estados hover, foco, desabilitado e mensagens. Verificar imagens e widget separadamente.
4. **Teclado e foco:** usar elementos HTML nativos; Tab e Shift+Tab percorrem a interface, Enter e Espaço ativam botões, e setas operam rádios e selects nativos. Corrigir ordem, foco após navegação SPA e retorno após fechar menus; garantir que cabeçalho fixo não esconda o foco. Menu móvel deve ter `aria-controls`, `aria-expanded` sincronizado e nome atualizado. Acordeão deve usar botão com `aria-expanded` e `aria-controls`, painel `hidden` sincronizado e ativação por Enter/Espaço. Não criar atalhos com setas onde o padrão nativo não os exige.
5. **Formulários:** associar `label` a cada campo, explicar formato antes do preenchimento, usar `autocomplete`, `inputmode` e máscaras que aceitem colar e editar. Associar ajuda e erro por `aria-describedby`, marcar `aria-invalid` e levar foco ao resumo ou primeiro erro após envio. Não apagar dados corrigíveis; oferecer instruções específicas e confirmação de salvamento. Não usar placeholder como único rótulo.
6. **VLibras:** seguir a integração oficial, conferir se a versão carregada inicializa automaticamente para evitar duplicação, tratar indisponibilidade do serviço sem quebrar a página e testar abertura, foco, sobreposição e tradução em telas pequenas. O recurso é tradução automática e não substitui intérprete humano em situações apropriadas.
7. **Conteúdo e mídia:** manter `lang="pt-BR"`; dar `alt` descritivo a imagens informativas e `alt=""` às decorativas. Usar fotos autorizadas de bancos públicos ou imagens geradas, com fonte e autoria verificáveis no rodapé ou canto superior direito. Se houver áudio ou vídeo, oferecer controles por teclado, legendas e alternativas adequadas.
8. **Responsividade:** validar 320, 375, 768, 1024 e 1440 px, inclusive com texto ampliado. Usar grids flexíveis, quebra de texto e menus acessíveis; evitar rolagem horizontal para conteúdo comum. Testar aumento de espaçamento de texto e orientação retrato/paisagem.
9. **Verificação final:** executar análise automatizada, contraste por estado, teste integral apenas com teclado e leitores NVDA/Firefox ou Chrome e VoiceOver/Safari, além de testes em celular. Observar pessoas idosas realizando o fluxo completo, sem orientá-las, registrar dificuldades e repetir após correções. Documentar resultados e pendências antes de declarar conformidade.

## Fontes

- [WCAG 2.2 — W3C](https://www.w3.org/TR/WCAG22/)
- [Integração do VLibras em páginas web](https://vlibras.gov.br/doc/widget/installation/webpageintegration.html)
- [VLibras — Governo Digital](https://www.gov.br/governodigital/pt-br/acessibilidade-e-usuario/vlibras)
