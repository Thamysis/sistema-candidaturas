# LunoJob

Plataforma de vagas com cadastro e login de candidatos e recrutadores, perfis, publicação de vagas e candidaturas. Interface em português, responsiva e com suporte a teclado.

## Demonstração estática opcional

A demonstração estática usa a mesma interface de busca, vaga, revisão e acompanhamento, com duas vagas fictícias. O envio é simulado e fica na sessão da aba. O fluxo pode ser testado sem cadastro nem dados pessoais.

```powershell
npm run build
python -m http.server 3031 --directory dist
```

Abra <http://localhost:3031/>. Use **Explorar vagas**, abra **Assistente de atendimento**, consulte os requisitos, selecione **Continuar na demonstração**, confirme o envio e abra **Ver minhas candidaturas**.

O comando `npm run build` gera o pacote estático opcional em `dist/`. O deploy da Vercel usa outro comando e serve a aplicação completa com o banco Turso.

## Executar

Requer Node.js 22.13 ou superior. Use `npm ci` após clonar ou atualizar o repositório para instalar as dependências.

```powershell
npm start
```

Acesse <http://localhost:3000>. Para usar outra porta, defina a variável `PORT`.

## Dados fictícios para apresentação

Na pasta do projeto, execute:

```powershell
npm run seed
npm start
```

O comando aplica [seed/presentation.sql](seed/presentation.sql) ao mesmo SQLite usado pela aplicação. Ele cria uma recrutadora, duas pessoas candidatas, três vagas abertas e duas candidaturas em etapas diferentes. Pode rodar com o servidor ativo. Repetir a carga não duplica registros nem restaura candidaturas retiradas.

O seed cria senhas exclusivas para as contas fictícias e mostra o caminho do arquivo de acessos. Guarde esse arquivo no computador ou servidor da apresentação. O banco e o arquivo de acessos ficam fora do Git.

1. Entre como Clara Luz e abra **Minhas candidaturas** para ver um exemplo já em análise.
2. Busque **Assistente de atendimento em biblioteca** e envie uma nova candidatura.
3. Entre como Marina Vale, abra as candidaturas dessa vaga e avance a candidatura de Clara para outra etapa. Já existe uma candidatura fictícia em entrevista.

## Publicar a versão completa na Vercel

1. No [painel Turso](https://app.turso.tech/), abra **Databases** e crie um banco para a LunoJob. Anote o motor escolhido (**Turso** ou **libSQL**). Abra os dados de conexão do banco e gere um token de acesso ao banco com permissão de escrita. [Integração da Vercel com o Turso](https://docs.turso.tech/integrations/vercel)
2. No projeto da Vercel, abra **Settings → Environment Variables** e configure as variáveis no ambiente correspondente ao deploy. Use **Production** para o endereço principal e **Preview** se quiser testar a branch antes de mesclar.

   | Variável | Valor |
   | --- | --- |
   | `TURSO_DATABASE_URL` | URL de conexão do banco da LunoJob |
   | `TURSO_AUTH_TOKEN` | Token desse banco, com escrita |
   | `TURSO_ENGINE` | `turso` para o motor Turso ou `libsql` para o motor libSQL |
   | `LUNO_SEED_PASSWORD` | Senha inicial escolhida para as três contas fictícias. Use 12 a 128 caracteres, com letras maiúsculas, minúsculas, número e símbolo. |

3. Envie o código ao GitHub. Para o endereço principal, use a branch de produção configurada na Vercel. Se o código já foi publicado antes de definir as variáveis, execute **Redeploy** para incorporá-las. O `vercel.json` usa `npm run build:vercel` e `dist/site`.
4. Abra o endereço do deploy e acesse `/api/jobs`. A primeira chamada inicializa as tabelas e o seed. Depois, abra a página inicial e entre com `candidata@lunojob.example` ou `recrutadora@lunojob.example`, usando a senha de apresentação que você configurou. O seed é aplicado uma vez por banco e as contas locais continuam separadas.

## Fluxos

- Candidato: criar conta, preencher o perfil em quatro etapas com salvamento explícito, anexar currículo PDF/DOC/DOCX (até 2 MB), buscar vagas, candidatar-se, acompanhar ou retirar candidatura.
- Recrutador: criar conta com empresa, editar perfil, publicar/editar/encerrar vagas, ver candidatos, baixar currículos e atualizar etapas.
- Login: senha armazenada com `scrypt`; sessão de 7 dias em cookie `HttpOnly` e `SameSite=Lax`.

Os dados ficam em `data/lunojob.sqlite`, ignorado pelo Git. Para produção, configure HTTPS e `NODE_ENV=production` para que o cookie de sessão use `Secure`. Faça backup periódico do banco. O sistema não envia e-mails e não possui recuperação de senha.

## Verificação

```powershell
npm test
```

O teste cobre publicação e candidatura pela API. A verificação em navegador da demonstração e do perfil está descrita no [PDF complementar](output/pdf/LunoJob-documento-complementar-com-Figma.pdf).

## Avaliação com o público-alvo

1. Convide pelo menos uma pessoa do público-alvo e combine como o grupo acompanhará a sessão. Use a aplicação com as contas fictícias e peça autorização antes de capturar a tela.
2. Peça à pessoa que encontre a vaga de atendimento, descubra como a entrevista pode ser feita, envie uma candidatura a uma vaga fictícia e encontre a confirmação. Ofereça a possibilidade de usar tamanho do texto, contraste ou VLibras conforme a preferência.
3. Registre se a pessoa concluiu cada parte sozinha, com ajuda ou se encontrou uma barreira. Anote em qual tela ocorreu, o que a pessoa tentou fazer e o que ela sugeriu. Registre apenas as informações necessárias, com consentimento.
4. Envie os formulários oficiais do participante e do grupo e a captura solicitada até **08/12/2026**. Atualize a declaração no PDF com o nível de autonomia realmente observado.
