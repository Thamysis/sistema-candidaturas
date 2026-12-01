# LunoJob

Plataforma de vagas com cadastro e login de candidatos e recrutadores, perfis, publicação de vagas e candidaturas. Interface em português, responsiva e com suporte a teclado.

## Demonstração para avaliação

A demonstração estática usa a mesma interface de busca, vaga, revisão e acompanhamento, com duas vagas fictícias. O envio é simulado e fica na sessão da aba. O fluxo pode ser testado sem cadastro nem dados pessoais.

```powershell
npm run build
python -m http.server 3031 --directory dist
```

Abra <http://localhost:3031/>. Use **Explorar vagas**, abra **Assistente de atendimento**, consulte os requisitos, selecione **Continuar na demonstração**, confirme o envio e abra **Ver minhas candidaturas**.

`vercel.json` configura a publicação de `dist/` na Vercel. A pasta também pode ser publicada diretamente em hospedagem estática, inclusive em um subdiretório. O endereço público anterior ainda serve o protótipo InfoJobs. Após publicar esta versão, teste em uma janela privada e coloque o endereço no [documento complementar](docs/documento-complementar.html).

## Executar

Requer Node.js 22.13 ou superior. Não há dependências externas.

```powershell
npm start
```

Acesse <http://localhost:3000>. Para usar outra porta, defina a variável `PORT`.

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

1. Convide pelo menos uma pessoa do público-alvo e combine como o grupo acompanhará a sessão. Use a demonstração e peça autorização antes de capturar a tela.
2. Peça à pessoa que encontre a vaga de atendimento, descubra como a entrevista pode ser feita, envie uma candidatura simulada e encontre a confirmação. Ofereça a possibilidade de usar tamanho do texto, contraste ou VLibras conforme a preferência.
3. Registre se a pessoa concluiu cada parte sozinha, com ajuda ou se encontrou uma barreira. Anote em qual tela ocorreu, o que a pessoa tentou fazer e o que ela sugeriu. Registre apenas as informações necessárias, com consentimento.
4. Envie os formulários oficiais do participante e do grupo e a captura solicitada até **08/12/2026**. Atualize a declaração no PDF com o nível de autonomia realmente observado.
