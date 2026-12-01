-- O carregador fornece os hashes como parâmetros SQL, sem armazenar senhas no repositório.
-- Dados inteiramente fictícios para apresentação acadêmica.
WITH accounts(email, name, password_hash, role, company, headline, location, bio, skills) AS (
  VALUES
    ('recrutadora@lunojob.example', 'Marina Vale', :recruiter_hash, 'recruiter', 'Instituto Horizonte Cultural',
     'Coordenação de pessoas', 'São Paulo, SP', 'Instituto fictício dedicado a bibliotecas e projetos culturais.', ''),
    ('candidata@lunojob.example', 'Clara Luz', :candidate_hash, 'candidate', '',
     'Atendimento e organização de acervos', 'São Paulo, SP',
     'Experiência em atendimento ao público e cadastro de empréstimos em projetos culturais.', 'Atendimento, planilhas, organização'),
    ('candidato@lunojob.example', 'Rafael Couto', :second_hash, 'candidate', '',
     'Apoio administrativo', 'Campinas, SP',
     'Experiência em revisão de cadastros e rotinas administrativas.', 'Revisão de cadastros, edição de textos')
)
INSERT INTO users (email, name, password_hash, role, company, headline, location, bio, skills)
SELECT a.email, a.name, a.password_hash, a.role, a.company, a.headline, a.location, a.bio, a.skills
FROM accounts AS a;

WITH openings(title, location, workplace, contract, description, requirements, accessibility) AS (
  VALUES
    ('Assistente de atendimento em biblioteca', 'São Paulo, SP', 'Presencial', 'CLT',
     'Receba visitantes, faça cadastros e ajude a organizar a retirada e a devolução de livros. A jornada é de 30 horas semanais, de segunda a sexta.',
     'Ensino médio completo e familiaridade com e-mail. A equipe oferece treinamento nas rotinas da biblioteca.',
     'A entrada não tem degraus. As perguntas da entrevista podem ser enviadas por escrito e o candidato pode escolher entrevista remota ou presencial.'),
    ('Auxiliar de catalogação digital', 'Campinas, SP', 'Remoto', 'CLT',
     'Revise títulos e descrições de documentos de um acervo digital. A equipe divide o trabalho em lotes semanais e oferece exemplos preenchidos.',
     'Ensino médio completo, leitura atenta e experiência básica com edição de textos.',
     'As instruções são enviadas por escrito. A conversa inicial pode ser feita por texto e a atividade prática pode ter tempo adicional.'),
    ('Apoio a oficinas culturais', 'São Paulo, SP', 'Híbrido', 'Estágio',
     'Apoie a inscrição de participantes, prepare materiais para oficinas e atualize a agenda. A parte presencial acontece em dois dias da semana.',
     'Estar cursando ensino superior e ter disponibilidade à tarde. A equipe acompanha as primeiras atividades.',
     'A programação da seleção é enviada com antecedência. A sala de oficinas tem acesso por elevador e há um espaço silencioso durante os intervalos.')
)
INSERT INTO jobs (recruiter_id, title, company, location, workplace, contract, description, requirements, accessibility)
SELECT u.id, o.title, u.company, o.location, o.workplace, o.contract, o.description, o.requirements, o.accessibility
FROM openings AS o
JOIN users AS u ON u.email = 'recrutadora@lunojob.example';

WITH samples(email, title, status, message) AS (
  VALUES
    ('candidata@lunojob.example', 'Auxiliar de catalogação digital', 'reviewing',
     'Já ajudei a revisar o cadastro de livros em um projeto cultural.'),
    ('candidato@lunojob.example', 'Assistente de atendimento em biblioteca', 'interview',
     'Tenho experiência de atendimento e interesse em trabalhar com o público.')
)
INSERT INTO applications (job_id, candidate_id, status, message)
SELECT j.id, c.id, s.status, s.message
FROM samples AS s
JOIN users AS c ON c.email = s.email
JOIN users AS r ON r.email = 'recrutadora@lunojob.example'
JOIN jobs AS j ON j.recruiter_id = r.id AND j.title = s.title;
