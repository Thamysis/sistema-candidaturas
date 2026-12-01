# LunoJob

Protótipo estático de um sistema de vagas, com cadastro simulado, tela de entrada, painéis de candidato e recrutador e fluxo de candidatura. A publicação da Vercel usa HTML, CSS e JavaScript e dispensa servidor de aplicação e banco de dados.

## Acessos fictícios para apresentação

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Candidata, Clara Luz | `candidata@lunojob.example` | `LunoJob#2026` |
| Recrutadora, Marina Vale | `recrutadora@lunojob.example` | `LunoJob#2026` |

O login da apresentação só aceita as contas acima. O formulário de cadastro usa dados fictícios, valida os campos e abre o painel do perfil selecionado. A senha digitada no cadastro é descartada. Ela não cria outro acesso para entrar depois de sair.

O catálogo já inclui 20 vagas fictícias abertas, todas cadastradas pela recrutadora Marina Vale. Vagas criadas, candidaturas e alterações de perfil ficam na sessão da aba. Os anexos ficam apenas na memória da página. Nenhuma ação do fluxo envia dados para uma API.

## Roteiro de apresentação

1. Abra **Explorar vagas** e escolha **Assistente de atendimento em biblioteca**. Consulte os requisitos e as adaptações.
2. Selecione **Já tenho conta** e entre como **Clara Luz**. Confira a vaga na tela de revisão e selecione **Enviar candidatura**.
3. Abra **Minhas candidaturas** para conferir o envio. Saia e entre como **Marina Vale** na mesma aba para ver a candidatura no painel da vaga e mudar a etapa.
4. Para demonstrar o cadastro, use **Criar conta** com dados fictícios. Candidato e Recrutador abrem painéis diferentes.

A vaga de biblioteca inclui uma [foto ilustrativa de Leo Okuyama no Unsplash](https://unsplash.com/photos/books-on-shelves-in-a-modern-library-reading-area-kmVR1xWdSxs). O crédito aparece no canto superior direito da imagem.

## Executar e testar

Requer Node.js 22.13 ou superior.

```powershell
npm start
npm test
```

Abra <http://localhost:3000/>. Para publicar, envie a branch ao GitHub e mescle o PR na branch de produção da Vercel. O repositório já define o build `npm run build` e a pasta de saída `dist`. A publicação dispensa variáveis do Turso.

## Relatório e avaliação

O [relatório complementar](output/pdf/LunoJob-documento-complementar-com-Figma.pdf) reúne o fluxo de apresentação, os critérios de acessibilidade e o link do Figma. A avaliação com o público-alvo deve registrar as etapas realizadas com independência, os pontos que exigiram ajuda e as barreiras observadas. Os formulários e o registro visual são previstos para 8 de dezembro de 2026.
