# Modificações

Registro do que foi feito no site e na VPS. Os dados de acesso (servidor, porta SSH, usuário e senhas) ficam só no `.env` local, **fora deste repositório**, que é público.

## 31/12/2026: o site novo também no computador e no tablet

- **Um site só:** o `.htaccess` agora entrega as páginas de `app/` em todo aparelho. A mesma página se ajusta à tela, então não existe mais uma versão por aparelho, e o `Vary: User-Agent` saiu. As páginas antigas da raiz ficam de reserva; o comentário do `.htaccess` diz como voltar.
- **Quando vale o desenho de computador:** tela de pelo menos 740 × 500, ou de qualquer altura se tem mouse (notebook com zoom alto). A mesma conta aparece em quatro lugares, e muda junto: `media` do `computador.css` e do `medicos.css` nas páginas, `PC` no `app.js` e o contrário dela no `barra.css`.
- **Médicos e horários (computador e tablet):** lista com foto, onde atende, idade e os próximos horários; filtros de data, unidade e crianças; mapa das duas unidades; busca por especialidade, nome ou sintoma. Tocar num horário abre a janela de agendar já no pagamento. Cada médico tem a página dele, com valores, convênios e horários.
- **De onde vêm os horários:** o `medicos.js` tenta `/api/vagas` (todos de uma vez). A agenda ainda não tem essa rota, então ele pede `/api/horarios` só dos médicos que estão na tela, dois por vez. Quem sai da tela sai da fila: ao escolher uma especialidade, os médicos dela vêm na frente. O celular não pede nada disso.
- **Rota da Portaria 2:** ia para a Rua 128, que é a Portaria 1. Agora vai pelo ponto no mapa, na frente da escada da Avenida Treze, em Atendimento, Meus agendamentos, na página do médico e na janela de Timóteo.
- **Valor sem cadastro:** quando a consulta vem zerada da agenda, a janela de agendar diz que o valor é na recepção, no lugar de "R$ 0,00".
- **Política de privacidade:** os nomes de médicos, especialidades e exames e a busca ficam escondidos do Clarity em todo aparelho (o texto dizia "no celular"), e o trecho do mapa não fala mais da página inicial.
- Versões: `app.js` 7, `app.css` 5, `barra.css` 5, `agenda.js` 12, `agendamentos.js` 4. Novos: `computador.css` 1, `medicos.css` 1 e `medicos.js` 2.

## 30/12/2026: slides do celular passando sozinhos

- **Início do celular:** os três slides passam de 4 em 4 segundos, sem parar (antes davam uma volta e paravam). A contagem espera com o dedo no slide, a página rolada, uma janela aberta, a agenda aberta ou outra tela. Para quem pede menos movimento no aparelho, eles continuam parados.
- **Como a volta não pisca:** no fim da fila entram cópias do primeiro e do segundo (`data-copia`), e a ponta do terceiro aparece antes do primeiro. Ao chegar numa cópia, a fila pula para o slide de verdade, e nada muda na tela.
- Versões: `app.js` 6, `app.css` 4.

## 28/12/2026 (noite): privacidade, busca e campos

- **Clarity:** se a janela de agendar abrir antes de o `clarity.js` chegar (internet lenta), a gravação nem começa: o `agenda.js` marca `window.cdAgendou` e o `clarity.js` lê. O campo de busca do celular tem `data-privado="hidden"`, que faz o Clarity ignorar o que é digitado (não tirar). A clínica e Atendimento, no celular, também escondem os nomes (`data-clarity-mask` no `<main>`).
- **Meus agendamentos (celular e computador):** depois de 30 minutos sem uso, a lista sai da tela sozinha e o CPF não fica escrito.
- **Campos:** colar o CPF, a data ou o celular com texto, espaço ou +55 na frente funciona.
- **Pagamento, na janela de agendar:** se os convênios não carregam, aparece "Tentar de novo".
- **Textos do computador:** a página inicial diz 2 unidades (dizia 3), e Atendimento não promete mais mostrar quem atende cada convênio.
- **Busca do celular:** "resultado" leva a Exames, "convênio" ou o nome do plano abre a lista de convênios, e o plural funciona ("cataratas").

## 28/12/2026 (noite): correções da revisão geral

Nada mudou no visual aprovado. São consertos achados testando tudo de novo no celular e no computador.

- **Meus agendamentos (celular e computador):** remarcar e cancelar mandam um pedido só, mesmo com toque repetido. Se a conexão cai depois de gravar, a lista é lida de novo e o aviso manda conferir antes de repetir. A resposta atrasada de quem já saiu não aparece para quem entrou depois. Depois de 30 minutos sem uso, a lista sai da tela. "Sair" limpa o CPF.
- **CPF e nascimento:** o número errado é avisado antes de ir para o servidor, e corrigir no meio do campo não embaralha mais. As duas contas ficam no `agenda.js` (`window.cdCampos`), usadas também pelo Meus agendamentos.
- **Janela de agendar:** botão "Tentar de novo" quando os horários não carregam, "Escolher outro horário" quando alguém marcou antes, e o WhatsApp escrito nos avisos virou link.
- **Busca do celular:** entende frase ("dor nas costas", "exame de sangue"), primeiro e último nome do médico e mais palavras do dia a dia (campo `busca` e lista `APELIDOS` do `app.js`).
- **Letra do celular aumentada (130% e 160%) e celular deitado:** o título dos slides não passa por cima do rosto, as abas e os cartões cabem na tela e o botão principal fica livre da barra. O teto é em pixels com `min()`: na letra normal fica igual.
- **CardFácil:** o cartão diz "a partir de R$ 40, conforme o plano". **Exames:** a foto leva "Imagem ilustrativa.".
- **Política:** diz que só o CPF fica na aba do navegador depois de marcar, e some quando ela é fechada.
- Versões: `agenda.js` 10, `agenda.css` 4, `meus-agendamentos.js` 5, `app.js` 4, `app.css` 3, `dados.js` 4, `app/agendamentos.js` 2, `paginas.css` 2, `barra.css` 4.

## 28/12/2026: slides no início do celular, páginas novas e WhatsApp no lugar do telefone

- **WhatsApp no site inteiro, celular e computador:** todo "ligar" virou conversa no WhatsApp (31) 3849-6156. Continuam como ligação só o 192 (SAMU) e o botão dentro do passeio 3D, que não foi mexido. A mensagem pronta é sempre genérica ("quero agendar", "quero falar com a unidade de Ipatinga"): **nunca pode levar especialidade, médico ou exame**, porque o endereço do link pode ir para o Clarity. No app, os links saem da função `zap()` do `app.js`.
- **Ipatinga usa o mesmo número**, com o nome da unidade na mensagem. O (31) 99745-4281 saiu do site.
- **Três slides no início do celular:** resultado de exames, especialidades e cirurgias, e Centro Oftalmológico. Dão uma volta sozinhos e param no primeiro. Qualquer toque para de vez. O resultado de exames fica em primeiro de propósito: é o mais usado.
- **Duas telas novas (`p2` e `p3`):** abrem pelos slides, com a foto crescendo até virar o topo. O nome é neutro e o endereço não muda, porque os dois iriam para o Clarity. A tela aberta fica no histórico (`history.state.tela`).
- **Páginas de dentro com o mesmo layout do app:** Meus agendamentos, A clínica, Atendimento, Privacidade e 404 ganharam versão própria em `site/app/` (`paginas.css`, `paginas.js` e, só no Meus agendamentos, `agendamentos.js`). O endereço é o mesmo de sempre. Saiu das páginas da raiz o que era só do celular.
- **Meus agendamentos no celular:** faz tudo o que a página do computador faz, com as mesmas rotas da agenda. A sessão fica só na aba (`sessionStorage`) e some ao fechar. **Não carrega o Clarity**, igual à do computador, e não pode carregar.
- **A política existe duas vezes** (`privacidade.html` e `app/privacidade.html`), com o mesmo texto. `ferramentas/confere-celular.py` acusa se uma mudar e a outra não.
- **Tela de exames:** foto realista (`app/exames.webp`) no lugar dos objetos 3D.
- **Unidades no celular:** "Timóteo, Portaria 1", "Timóteo, Portaria 2" e "Ipatinga", com o mesmo endereço em todas as telas. A lista fica no `js/agenda.js` (`UNIDADES_APP`), vale na janela de agendar e no Meus agendamentos, e só no celular. No computador continua o que vem da agenda.
- **Fotos novas do celular:** `app/recepcao.webp` é a `img/recepcao.webp` com o branco corrigido, no mesmo tamanho.
- **Topo do início:** logo na esquerda, Meus agendamentos e WhatsApp juntos na direita.
- **Textos das telas novas:** listas `cirurgias`, `exames` e `olhos` do `dados.js`. Só entrou o que tem registro na agenda da clínica, conferido no Feegow. O campo `busca` são outras palavras que levam ao item na tela Buscar. Os textos do Centro Oftalmológico são os do site do COD. A lista de exames da tela Exames é a mesma.
- **Fotos dos slides:** `app/slides/s1` a `s3` (cartão, 2400×1080, casal na metade direita) e `p2` e `p3` (topo da tela, 1440×1900). Saíram das duas fotos da equipe (`s1` da de jaleco, as outras da de roupa social), com a parede trocada para o petróleo do site. Em `p2`, a manga da direita foi completada: na foto original tem outra pessoa na frente. `o1` a `o4` são as ilustrações do site do COD.
- `agenda.js` foi para `?v=9`, `meus-agendamentos.js` para `?v=4` e `site.js` ganhou `?v=2`. Se a internet cai no meio, o aviso agora sai em português.

## 28/12/2026: versão de celular com cara de app

Quem abre o site no celular vê uma versão com barra embaixo (Início, Buscar, Agendar, Exames e Mais), tela de resultado de exames e tela cheia de cada médico. **Computador e tablet continuam iguais**: as páginas foram comparadas por imagem antes e depois, sem diferença.

- **Onde fica:** pasta `site/app/`. `index.html` (as telas), `app.css`, `app.js`, `dados.js` (textos, grafia dos nomes e lista de reserva), `slides/` (fotos dos slides) e `barra.css` (medidas, barra, agenda e aviso de cookies, em todas as páginas do celular).
- **Quem decide é o aparelho:** o `.htaccess` entrega `app/index.html` em `/` e `/exames.html` quando o navegador é de celular (`iPhone|iPod|Android.*Mobile`). O endereço não muda, e o `Vary: User-Agent` avisa o Google. **Ao mudar o teste, mude nos dois lugares:** `.htaccess` e `vite.config.js`.
- **Desligar rápido:** comentar as quatro últimas linhas do bloco "Celular" no `.htaccess`. O celular volta a receber as páginas da raiz.
- **Médicos:** a lista vem da agenda a cada visita. Quem entra ou sai no Feegow muda sozinho. Se a agenda não responder, vale a do `dados.js`. Especialidade nova aparece sem texto até alguém escrever no `dados.js`.
- **Foto de médico nova:** `app/medicos/p/<nome>.jpg` (redondinha, 400×500) e `app/medicos/g/<nome>.jpg` (tela cheia, 1440×1800), e o nome na lista `fotos` do `dados.js`. **Não reduzir nem comprimir.** Trocou a foto de alguém, aumente o `FOTOS_V` no `app.js`, porque o celular guarda as fotos por 30 dias.
- **Fotos dos médicos trocadas em 28/12/2026:** as de antes vinham das miniaturas de 200×250 da agenda, e abriam borradas na tela cheia. As de agora saíram das fotos grandes de cada um. O enquadramento da redondinha não mudou. Cinco (lista `abertas` do `dados.js`) aparecem mais abertas na tela cheia, para usar a foto toda. A do Dr. Humberto é pequena na origem: se a clínica mandar uma maior, trocar.
- **Agenda:** é a mesma janela do site. O `agenda.js` ganhou `data-agenda-medico` (abre com o médico escolhido) e `data-passo` (em que passo está). No celular, o botão voltar desfaz um passo por vez e não sai do site. Foi para `?v=8`.
- **Clarity:** no app, o que mostra especialidade, médico, exame ou busca tem `data-clarity-mask`, e nada disso aparece no endereço. O aviso de cookies espera na tela de exames, para não tapar o botão do resultado. Conferido lendo o que seria enviado.
- **Ao mudar:** aumente o `?v` do arquivo no `app/index.html` e nas outras páginas de `app/` que o usam (o `ferramentas/confere-celular.py` mostra se faltou alguma).

## 23/12/2026: Microsoft Clarity (mapa de calor e gravação das visitas)

- **Projeto:** "Clínica Dias" em clarity.microsoft.com, código `zxon6lgspf`, setor Saúde e Bem-estar. Para esse setor a Microsoft exige termos adicionais (já aceitos): **nenhum dado de saúde pode ir para o Clarity**. As travas abaixo existem por causa disso.
- **Entra junto com o aviso de cookies**: aviso curto, com a frase padrão de cookies, link para a política de privacidade e os botões "Recusar" e "Aceitar". O Clarity só carrega depois do "Aceitar". A escolha fica no `localStorage` (`cd-cookies`). Arquivos: `site/js/clarity.js` e `site/css/aviso.css` (este só é baixado quando o aviso aparece).
- **Cookies:** com o aceite, só os dois do Clarity no domínio da clínica (`_clck` e `_clsk`). Publicidade fica negada no `consentv2`, e o `crossorigin="anonymous"` evita um terceiro cookie, da Microsoft.
- **Agendamento fora da gravação:** o `agenda.js` chama `cdClarity.parar()` ao abrir a janela, e a gravação só volta na próxima página. O Clarity religa sozinho em alguns casos (botão Voltar, muito tempo parado), e o `parar()` cobre isso. A janela também tem `data-clarity-mask`. O `agendamentos.html` **não carrega o `clarity.js`, e não deve carregar**.
- **Especialidades:** a lista e o painel da home têm `data-clarity-mask`. O nome não é enviado, só a posição do clique.
- **Passeio 3D:** sem o Clarity, para não pesar.
- **CSP (`.htaccess`):** `https://*.clarity.ms` entrou no `script-src` e no `connect-src`. No `img-src` não, de propósito: a única imagem dele (`c.gif`) liga o visitante à publicidade do Bing. O navegador registra esse bloqueio no console, e é esperado.
- **Política de privacidade:** seção nova "Cookies e análise de uso", com a base legal (consentimento) e o botão "Mudar minha escolha". Também mudaram o resumo, "Dados neste site", "Com quem compartilhamos" e "Seus direitos".
- **Conferido com o Clarity de verdade**, lendo o conteúdo enviado: paciente inventado no modo demonstração (`?demo=1`), internet lenta, botão Voltar com o formulário preenchido e clique em agendar no instante em que o Clarity carrega. Nenhum dado do paciente saiu.
- `agenda.js` passou para `?v=7` em todas as páginas. Ao mudar o `clarity.js`, aumente o `?v` dele.

## 14/12/2026: unidade de Coronel Fabriciano fechou (13/12)

- Saiu de todas as páginas: cartão da home (Unidades), aba e pino do "Como chegar", rodapé das 7 páginas, cartão e FAQ do Atendimento, foto e textos da linha do tempo em A clínica, e as descrições para Google e WhatsApp.
- Contagens: "três unidades/endereços" virou "duas/dois", e o número de cidades em A clínica foi para 2.
- `img/og/clinica-dias-compartilhar.jpg`: só o texto foi trocado para "Consultas e exames em Timóteo e Ipatinga. Agende on-line.", na mesma fonte, cor e posição.
- Agenda: o Feegow ainda lista a unidade 1 (Coronel Fabriciano), sem nenhum médico nela. O `agenda.js` agora tira as unidades da lista `FECHADAS` mesmo que o Feegow ainda as mande. `agenda.js` passou para `?v=6`.
- A foto da fachada foi para `arquivo/imagens-sem-uso/`. O ponto também saiu de `ferramentas/mapa/desenha.py`.
- Layout: rodapé com 3 colunas, os cartões do Atendimento em 2 colunas sem altura mínima, e as fotos de "Hoje" em 2 colunas.

## 02/12/2026: fotos de mais 22 médicos no agendamento

- O MCP do Feegow não traz foto de profissional (`listar_profissionais` e `buscar_profissional` devolvem só id, nome e especialidade; o relatório `professionals` volta vazio).
- As fotos vieram da internet, quase todas do perfil de cada médico na Doctoralia. Foram recortadas em 200×250 no enquadramento das fotos dos oftalmologistas e aprovadas pelo Guilherme antes de entrar.
- **Ligadas à Clínica Dias pela fonte (14):** Amanda Marques, Ayrton Domingues, Douglas Lourenço Dias, Emanuel Franco, Felipe Ribeiro Maciel, Giovanna Pagung, Humberto Boy, Luis Gustavo Coelho, Marina Arthuso Vita, Monalisa Franco, Sabryna Damasceno, Thamires Nogueira, Tiara de Lima Ribeiro, Vanessa Silveira.
- **Nome, especialidade e região batem, mas a fonte não cita a clínica (7):** Bruno Nunes Ribeiro, Matheus Sena (o site não confirma o nome completo), Lorena Souza Rodrigues, Rafael Gramigna, Iane Dias Carneiro, Thales Costa Barroso, Vivian Scarlleth. Se algum estiver errado, apague o arquivo e tire o nome da lista `FOTOS`.
- **Dr. Hallan Reis Trindade:** foto de uma matéria do Hospital Márcio Cunha; mesmo rosto do Instagram dele (CRM 80552) e nome bordado no jaleco.
- **Sem foto em lugar nenhum (20):** Carlos Fontel Cal (no CNES está "Fontes Cal"), Ednardo Costa, Eduardo Moreira de Souza, Guerino de Marta, João Estevão Costa, Luiz Carlos Ramalho, Ricardo Barão, Ryann Duarte, Fernanda Pereira Santos, Gabriela Machado, Isabela Carvalhaes, Izadora Lopes, Larissa Gomes, Sheila Silveira, Tainá de Souza, Valéria Campos, Yala Quintão, Zuleide Mendes, Ludmila Perdigão, Patricia Biciati. Continuam com as iniciais até a clínica mandar as fotos.
- `agenda.js` passou para `?v=5` em todas as páginas.

## 23/11/2026: agendamento on-line pelo Feegow (em modo teste)

O paciente marca consulta pelo próprio site, em qualquer especialidade, no mesmo modelo do site do COD (cod.clinicadias.com).

### Como funciona

```
clinicadias.com (VPS da clínica, publicado pelo GitHub)
   │  janela de agendamento e página Meus agendamentos
   ▼
agenda.clinicadias.com (app agenda-clinica-dias no Coolify, 194.195.86.146)
   │  guarda o token do Feegow e só usa as ferramentas de agenda
   ▼
Feegow (MCP em mcpfeegow.clinicadias.com)
```

- **Ponte (servidor):** pasta `agenda/` deste repositório, publicada no Coolify como um app separado do COD. Contrato da API e variáveis em `agenda/README.md`. O token fica só nas variáveis do Coolify, nunca no GitHub. A pasta `agenda/` não vai para a VPS (o deploy copia só `site/`).
- **DNS:** registro A `agenda` → `194.195.86.146` na HostGator. O certificado é do Let's Encrypt, emitido pelo Coolify.
- **Site:**
  - `site/js/agenda.js` + `site/css/agenda.css`: a janela, em 6 passos (especialidade → médico → unidade → dia e hora → dados → confirmação). Abre em todo elemento com `data-agenda`; `data-especialidade="Cardiologia"` já abre na especialidade.
  - `site/agendamentos.html` + `site/js/meus-agendamentos.js`: o paciente entra com CPF e data de nascimento e vê, remarca ou cancela as consultas.
  - O endereço da ponte fica em `<html data-agenda-api="https://agenda.clinicadias.com/api/">`. No computador (127.0.0.1), o site usa a ponte local em `http://127.0.0.1:3100/api/`.
  - `.htaccess`: `https://agenda.clinicadias.com` entrou no `connect-src` do CSP.
  - A política de privacidade foi atualizada: o site agora pede dados para marcar a consulta.
- **Especialidades:** a lista vem do Feegow (só as que têm médico com horário livre nos próximos 30 dias). O site junta as repetidas (Ginecologia, as 5 de Odontologia, Oftalmologia Infantil).
- **Fotos dos médicos:** o MCP do Feegow não devolve foto de profissional (só de paciente). Ficam em `site/img/medicos/<nome-sem-acento>.jpg` (200×250, cabeça no alto, do peito para cima) e o nome entra na lista `FOTOS` do `agenda.js`. Sem foto, aparecem as iniciais.

### Janela nova e preços (23/11, à tarde)

- **Passos:** especialidade → médico → unidade → dia e hora → **pagamento** → paciente → confirmar.
- **Ficha da consulta:** no computador, uma coluna azul à esquerda vai mostrando cada escolha. Tocar numa linha volta àquele passo. No celular, ela vira uma linha de resumo embaixo do título.
- **Preços:** a ponte ganhou `GET /api/precos?profissional_id&unidade_id&especialidade_id`, que devolve o valor Particular no dinheiro/PIX e no cartão, além dos cartões de desconto (CardFácil, AAPI, Associação dos Aposentados, TomoCard), direto do Feegow. O resultado fica guardado por 1 hora. A tabela "Parceria" é interna e fica de fora.
- **Pagamento sempre na clínica, no dia:** o site não cobra nada. A confirmação e a tela final mostram o valor e a forma de pagamento escolhida.
- **Cartões de desconto:** por enquanto não entram como opção no site. Aparece só a frase "Tem CardFácil ou outro cartão de desconto? Ligue…".
- **Tela final:** botões "Salvar no calendário" (arquivo .ics com lembrete 2 h antes) e "Meus agendamentos".
- **Marcação real ligada** (`PERMITIR_AGENDAR=1`) desde 23/11, com o ok do Guilherme.

### Revisão cruzada das duas sessões (23/11, fim da tarde)

- **Privacidade (LGPD):** o passo Paciente pede **CPF e data de nascimento juntos**. A ponte só devolve o cadastro (primeiro nome, nome e celular mascarado) e só deixa marcar se a data bater com o cadastro. Antes, só o CPF devolvia nome, celular e e-mail. Paciente já cadastrado só confirma o celular, que é opcional.
- **Erros do Feegow** não aparecem mais para o paciente. A ponte troca por "Não conseguimos concluir agora. Ligue…".
- **Janela:** tenta carregar a lista de novo sozinha se a ponte estiver reiniciando. Juntar especialidades não perde médico. Se a conexão cair na hora de marcar, a janela avisa para conferir em Meus agendamentos. O arquivo do calendário (.ics) é gravado em UTC, para abrir certo no Outlook e no Android.
- **Cache:** os arquivos da janela levam `?v=N` no HTML. Ao mudar `agenda.js`, `agenda.css` ou `meus-agendamentos.js`, aumente o número em todas as páginas.

### Modo teste

Para testar sem gravar, use `PERMITIR_AGENDAR=0` (por exemplo, rodando a ponte no computador com `python3 agenda/servidor.py` e um `agenda/.env` com `PORT=3100` e `CORS_ORIGINS=http://127.0.0.1:8080`): o site faz tudo com horários reais, mas **não grava nada**: no fim aparece "Teste concluído. Nada foi marcado na agenda". Para ligar a marcação de verdade, a clínica aprova, alguém muda `PERMITIR_AGENDAR=1` no app agenda-clinica-dias e faz o redeploy.

### Pendências

- [x] Marcação real ligada em 23/11.
- [ ] Decidir se os cartões de desconto entram como opção de pagamento no site.
- [ ] Fotos dos 20 médicos que ainda aparecem com as iniciais (ver 02/12).
- [ ] Endereço da unidade Timóteo · Portaria I: o Feegow diz "Rua Doutor Tadeu Damásio dos Reis, 450", e o site usa "Rua Cento e Vinte e Oito, 14".
- [ ] No Feegow, Infectologia, Obstetrícia, Nutrologia, Psicanálise e Psicopedagogia usam a "CONSULTA UROLOGISTA" (3229) como consulta padrão. Por isso ficaram fora do agendamento on-line até a clínica corrigir.
- [ ] Cinco profissionais sem tratamento (Dr./Dra.) no Feegow.

## 13/11/2026: site novo no ar e publicação automática

### 1. Troca do site antigo pelo novo

- **Antes:** a clinicadias.com tinha um site estático com `index`, `quem-somos`, `contato`, `localizacao` e `404`.
- **Agora:** o conteúdo de `site/` está em `/www/wwwroot/clinicadias.com`, sem a `_previa/`.
- **Servidor:** VPS com aaPanel e **Apache 2.4**, não nginx. Por isso as regras de servidor ficam no `site/.htaccess`, e não na configuração do nginx descrita no LEIA-ME.
- **Preservados no servidor:** o `.user.ini`, que é imutável e criado pelo aaPanel, e o `.well-known/`, que a renovação do SSL usa. O banco de dados não foi tocado.
- **Backup do site antigo:**
  - no servidor: `/www/backup/clinicadias/site-antigo-20261113.tar.gz`
  - no PC: `arquivo/backup-vps/site-antigo-20261113.tar.gz`, que fica fora do git

### 2. `site/.htaccess`

Junta as regras de segurança que já existiam na VPS com o que o site novo precisa:

- **Tipos de arquivo:** registra `.mjs` (mapa), `.wasm` (Draco do passeio) e `.glb` (modelo 3D). Sem isso, o mapa e o passeio não abrem.
- **Arquivos liberados:** o `.htaccess` antigo bloqueava `.mjs` e `.json`, que agora são usados (`maplibre-gl.mjs` e `passeio/modelos/luz.json`). Continuam bloqueados os arquivos ocultos e os de backup ou código (`.env`, `.sql`, `.zip`, `.md`, `.ps1`, `.py`, `.blend`…).
- **Política de segurança (CSP):** libera só o que o site carrega de fora:
  - `cdn.jsdelivr.net`: three.js e gsap do passeio;
  - `tiles.openfreemap.org`: o mapa;
  - `places.googleapis.com`: as avaliações;
  - `*.googleusercontent.com`: as fotos de quem avaliou;
  - `blob:` e `wasm-unsafe-eval`: mapa e Draco;
  - `unsafe-inline`: os scripts e estilos que estão no próprio HTML.

  **Se o site passar a usar outro domínio externo, ele precisa entrar no CSP.**
- **Página 404:** `ErrorDocument 404 /404.html`.
- **Endereço:** força o `https` e tira o `www`.
- **Redirecionamentos 301 do site antigo:** `quem-somos.html` → `a-clinica.html`, `contato.html` → `atendimento.html` e `localizacao.html` → `atendimento.html`.
- **Cache:** 30 dias para imagens, fontes e áudio, 7 dias para `.glb` e `.wasm`, 1 dia para CSS e JS. O HTML é sempre conferido.

### 3. SEO

- Criado o `site/sitemap.xml`, com as 5 páginas e o `/passeio/`.
- Acrescentada no `site/robots.txt` a linha `Sitemap: https://clinicadias.com/sitemap.xml`.

### 4. Publicação automática (GitHub → VPS)

Um push no `main` entra no ar em **até 5 minutos**, sem precisar subir nada à mão.

- **Como funciona:** o cron do root roda `/usr/local/bin/deploy-clinicadias` a cada 5 minutos. O script compara o último commit do `main` no GitHub com o último publicado. Se for o mesmo, encerra sem fazer nada: não reinicia o Apache nem nenhum serviço, e não usa pm2. Se mudou:
  1. baixa as mudanças numa cópia que só traz a pasta `site/` (`/opt/clinicadias/repo`);
  2. confere os arquivos essenciais (`index.html`, `404.html`, `.htaccess`, `passeio/index.html`, `js/site.js`, `css/site.css`). Se faltar algum, **não publica** e registra o erro;
  3. faz um backup do site atual em `/www/backup/clinicadias/auto/`, guardando os 5 últimos;
  4. sincroniza `site/` com a pasta do domínio usando `rsync --delete`: o que sai do repositório sai também do site. Nunca mexe no `.user.ini`, no `.well-known/` nem na `_previa/`;
  5. registra o commit publicado em `/var/log/clinicadias-deploy.log`, que é compactado todo mês.
- **Por que o servidor busca no GitHub, em vez de o GitHub enviar:** o repositório é público, então o servidor não precisa de senha nem de chave para buscar as mudanças. Também não fica nenhuma credencial do servidor guardada no GitHub. E a conta `TTiDias` não tem permissão de admin no repositório, que seria necessária para cadastrar Secrets ou Webhooks.
- **Teste:** um commit de teste entrou no ar em cerca de 3,5 minutos, e o revert dele em cerca de 4,5 minutos.

**Comandos no servidor** (com `sudo`):

| Comando | Para quê |
|---|---|
| `deploy-clinicadias --forcar` | publica o `main` na hora, sem esperar o cron |
| `deploy-clinicadias --restaurar` | volta o backup mais recente |
| `tail /var/log/clinicadias-deploy.log` | mostra o que foi publicado e quando |

**Regras a partir de agora:**
- O GitHub é a única fonte do site. **Não edite arquivos direto na VPS**, porque a próxima publicação sobrescreve.
- Qualquer pessoa com permissão de escrita no repositório publica direto no site. Para exigir revisão antes de publicar, o dono do repositório pode proteger o `main` e exigir Pull Request.
- Para desfazer uma alteração no ar, dê `git revert` no GitHub.

### Pendências

- [ ] **`www.clinicadias.com` com o certificado SSL inválido.** No aaPanel, em Site → clinicadias.com, adicione o domínio `www.clinicadias.com` e reemita o SSL. O redirecionamento para o endereço sem `www` já está pronto no `.htaccess`.
- [ ] **Avaliações ao vivo do Google.** Hoje o site mostra os 4 depoimentos fixos, porque falta a chave da API do Google Places.
- [ ] **Enviar o `sitemap.xml` no Google Search Console.**
- [ ] **Trocar as senhas do servidor** e passar a usar chave SSH em vez de senha.
- [ ] **Consertar o FTP da VPS.** O Pure-FTPd dá erro `pure-pw mkdb`. Não afeta este site, mas afeta qualquer outro que dependa de FTP.
