/* Clínica Dias no celular, com cara de app: a versão de celular da página inicial e da de exames.

   1. Só chega ao celular. Quem decide é o .htaccess, e as páginas de dentro fazem o mesmo teste no <head>.
   2. A janela de agendar é a mesma do site (js/agenda.js) e abre em todo elemento com data-agenda. Daqui ela recebe o
      médico escolhido em data-agenda-medico.
   3. Quem atende vem da agenda, a cada visita. O dados.js tem a lista de reserva, os textos e a grafia dos nomes.
   4. Nenhum dado de saúde pode ir para o Clarity: o que mostra especialidade, médico, exame ou busca leva
      data-clarity-mask no HTML, e nada disso entra no endereço da página nem no texto pronto do WhatsApp.
   5. As telas p2 e p3 são as páginas do segundo e do terceiro slide do início. Os textos delas estão no dados.js. */
(function () {
  "use strict";

  var D = window.DADOS;
  var raiz = document.documentElement;
  var QUIETO = matchMedia("(prefers-reduced-motion: reduce)");
  var PC = matchMedia("(min-width: 740px) and (min-height: 500px), (min-width: 740px) and (hover: hover) and (pointer: fine)"); // o computador usa as mesmas telas, com as listas em colunas (computador.css)
  var LARGO = matchMedia("(min-width: 1100px)"); // três colunas nas listas; abaixo disso, duas (tablet em pé)
  var NUMERO = "(31) 3849-6156";
  // todo contato vai para o WhatsApp da clínica. "fim" completa a mensagem pronta: nunca com especialidade, médico ou exame
  function zap(fim) { return "https://wa.me/553138496156?text=" + encodeURIComponent("Olá! Vim pelo site da Clínica Dias" + (fim || ".")); }
  var ZAP = zap(), ZAP_AGENDAR = zap(" e quero agendar.");

  /* cada tela tem endereço. /exames.html e /#especialidades também existem no computador, então o link copiado do
     celular abre no lugar certo lá. Quem lê o endereço é o cdTela(), no <head> */
  var ENDERECOS = { medico: "/#medicos", inicio: "/", buscar: "/#especialidades", exames: "/exames.html", mais: "/#mais", p2: "/", p3: "/" };
  var TITULOS = {
    inicio: "Clínica Dias | Medicina especializada em Timóteo - MG",
    buscar: "Especialidades e médicos | Clínica Dias",
    medico: "Médicos | Clínica Dias", // sem o nome: o título também vai para o Clarity
    exames: "Exames e resultados | Clínica Dias",
    mais: "Mais | Clínica Dias",
  };
  TITULOS.p2 = TITULOS.p3 = TITULOS.inicio; // o título da página também vai para o Clarity

  var UNIDADES = [
    {
      nome: "Timóteo", foto: "fachada-recepcao1", pos: "20% 50%", capa: "21% 50%",
      rua: "Rua Cento e Vinte e Oito, 14", bairro: "Santa Maria", curta: "Rua 128, 14", hora: "Seg. a sex., das 8h às 18h",
      zap: zap(" e quero falar com a unidade de Timóteo."),
      rota: "https://www.google.com/maps/dir/?api=1&destination=Rua%20Cento%20e%20Vinte%20e%20Oito%2C%2014%20-%20Santa%20Maria%2C%20Tim%C3%B3teo%20-%20MG",
      dentro: ["recepcao", "sala-espera", "dentro/f36", "dentro/f22"],
      // a outra entrada, pela Avenida Treze: vai pelo ponto no mapa, na frente da escada, porque o número da porta não é certo
      rota2: "https://www.google.com/maps/dir/?api=1&destination=-19.5428745%2C-42.6299178",
    },
    {
      nome: "Ipatinga", foto: "fachada-ipatinga", pos: "60% 50%", capa: "85% 50%",
      rua: "Avenida Brasil, 700", bairro: "Iguaçu", curta: "Av. Brasil, 700", hora: "Das 8h às 18h",
      zap: zap(" e quero falar com a unidade de Ipatinga."),
      rota: "https://www.google.com/maps/dir/?api=1&destination=Avenida%20Brasil%2C%20700%20-%20Igua%C3%A7u%2C%20Ipatinga%20-%20MG",
      dentro: [],
    },
  ];
  var CONVENIOS = [
    ["Abertta Saúde", "abertta.png"], ["Bradesco Saúde", "bradesco.svg"], ["Usisaúde", "usisaude.svg"], ["Cemig Saúde", "cemig.svg"],
    ["SulAmérica", "sulamerica.svg"], ["Cassi, Banco do Brasil", "cassi.png"], ["Saúde Caixa", "saudecaixa.webp"], ["Cenibra", "cenibra.svg"],
    ["Copass Saúde", "copass.webp"], ["PASA, Vale", "pasa.webp"], ["Polícia Militar", "pmmg.svg"], ["CardFácil", "cardfacil.svg"],
    ["CardFácil Empresarial", "cardfacil.svg"], ["AAPI", "aapi-marca.png"], ["AAPT", "aapt.webp"], ["Unipass", ""],
  ];
  var CONVENIOS_NO_INICIO = ["Bradesco Saúde", "Usisaúde", "SulAmérica", "Cemig Saúde", "Cassi, Banco do Brasil", "Saúde Caixa", "Abertta Saúde", "PASA, Vale", "Copass Saúde"];
  // na busca, o rosto de cada especialidade (começo do nome). Fora daqui, vale o primeiro com foto
  var ROSTOS = {
    "Cardiologia": "hallan", "Dermatologia": "marina", "Oftalmologia": "diego", "Ginecologia e Obstetrícia": "amanda",
    "Ortopedia e Traumatologia": "felipe-ribeiro", "Clínica Geral": "vanessa", "Psiquiatria": "matheus", "Pneumologia": "thales",
    "Nutrição": "sabryna", "Reumatologia": "rafael", "Coloproctologia": "vivian",
  };
  // especialidade que na agenda tem outro nome
  var NA_AGENDA = { "Cirurgia Vascular": "Angiologia" };

  /* ------------------------------------------------------------ utilidades */

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function limpa(t) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function ico(nome, classe) { return '<svg class="i ' + (classe || "") + '" aria-hidden="true"><use href="#i-' + nome + '"/></svg>'; }
  function link(h) { return ' href="' + h + '"' + (/^http/.test(h) ? ' target="_blank" rel="noopener"' : ""); }
  function semTitulo(nome) { return nome.replace(/^(Dra?|Sra?)\.\s*/i, ""); }
  // "Dr. Davidson Lourenço Dias" -> "davidson-lourenco-dias": o nome do arquivo da foto e o que a agenda recebe
  function chave(nome) { return limpa(semTitulo(nome)).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function iniciais(nome) { var p = semTitulo(nome).split(" "); return p[0][0] + p[p.length - 1][0]; }
  function curto(nome) { var p = semTitulo(nome).replace(/ (Filho|Neto|J[uú]nior|Sobrinho)$/i, "").split(" "); return (nome.match(/^Dra?\. /) || [""])[0] + p[0] + " " + p[p.length - 1]; }
  function areaCurta(n) { return n.replace(" e Obstetrícia", "").replace(" e Traumatologia", "").replace("Pediatria Geral", "Pediatria"); }

  /* ------------------------------------------------------------ médicos e especialidades */

  var conhecidos = {}; // todos os que já apareceram: o voltar do celular acha até quem saiu da lista
  function registra(d) {
    d.id = chave(d.nome);
    d.foto = D.fotos.indexOf(d.id) >= 0;
    conhecidos[d.id] = d;
    return d;
  }
  D.medicos.forEach(function (d, i) { registra(d).ordem = i; });

  function especialidade(nome) { return D.especialidades.filter(function (e) { return e.nome === nome; })[0]; }
  function medicosDe(nome) {
    return D.medicos.filter(function (d) { return d.esp.indexOf(nome) >= 0; }).sort(function (a, b) { return b.foto - a.foto; });
  }
  function rostoDe(nome) {
    var comFoto = medicosDe(nome).filter(function (d) { return d.foto; });
    return comFoto.filter(function (d) { return ROSTOS[nome] && d.id.indexOf(ROSTOS[nome]) === 0; })[0] || comFoto[0];
  }

  // a resposta da agenda no formato daqui: um médico por pessoa, com as especialidades no nome que o site usa
  function nomeNoSite(n) { n = n.replace(/\s*\(.*\)$/, ""); return D.apelidos[limpa(n)] || n; } // "Odontologia (geral)" -> "Odontologia"
  function daAgenda(j) {
    var lista = [], vistos = {};
    j.especialidades.forEach(function (e) {
      var nome = nomeNoSite(e.nome);
      e.medicos.forEach(function (m) {
        var cidades = m.unidades.filter(function (u) { return String(u) !== "1"; }) // 1 = Coronel Fabriciano, que fechou
          .map(function (u) { return j.unidades[u].nome.split(" · ")[0]; });
        if (!cidades.length) return;
        var id = chave(m.nome), d = vistos[id];
        if (!d) {
          d = vistos[id] = { nome: (conhecidos[id] || m).nome, esp: [], cidades: [], ordem: conhecidos[id] ? conhecidos[id].ordem : 999 };
          lista.push(d);
        }
        if (d.esp.indexOf(nome) < 0) d.esp.push(nome);
        cidades.forEach(function (c) { if (d.cidades.indexOf(c) < 0) d.cidades.push(c); });
      });
    });
    return lista.sort(function (a, b) { return a.ordem - b.ordem; });
  }
  function assinatura(lista) { return lista.map(function (d) { return [chave(d.nome), d.esp, d.cidades].join(); }).sort().join("|"); }

  function atualizaMedicos() {
    var api = raiz.getAttribute("data-agenda-api");
    if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) api = "http://127.0.0.1:3100/api/"; // igual ao agenda.js
    function avisa(j) { window.cdApp.agenda = j; window.cdApp.semAgenda = !j; if (window.cdMedicos) window.cdMedicos.chegou(j); }
    if (/[?&]demo=1\b/.test(location.search) || !window.fetch) return avisa(null);
    fetch(api + "medicos", { headers: { Accept: "application/json" } }).then(function (r) { return r.json(); }).then(function (j) {
      recebe(j);
      avisa(j);
    }).catch(function () { avisa(null); /* agenda fora do ar: fica a lista do dados.js */ });
    function recebe(j) {
      var lista = daAgenda(j);
      // resposta pela metade não apaga ninguém; lista igual não mexe na tela
      if (lista.length < D.medicos.length / 2 || assinatura(lista) === assinatura(D.medicos)) return;
      D.medicos = lista.map(registra);
      lista.forEach(function (d) {
        d.esp.forEach(function (n) { if (!especialidade(n)) D.especialidades.push({ nome: n, texto: "" }); });
      });
      D.especialidades.sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt"); });
      desenhaGente();
      mostra();
      mostraServicos();
    }
  }

  /* ------------------------------------------------------------ cartões e listas */

  var FOTOS_V = "?v=2"; // trocou alguma foto de médico, aumente: o celular guarda as fotos por 30 dias
  function fotoPequena(d) { return "/app/medicos/p/" + d.id + ".jpg" + FOTOS_V; }
  function fotoGrande(d) { return "/app/medicos/g/" + d.id + ".jpg" + FOTOS_V; }
  function cara(d, classe) {
    if (d.foto) return '<img class="' + classe + '" src="' + fotoPequena(d) + '" alt="" loading="lazy">';
    return '<span class="sem-foto ' + classe + '" aria-hidden="true">' + iniciais(d.nome) + "</span>";
  }
  // médico é sempre redondinho: foto, nome e uma linha embaixo. "area" é a especialidade em que ele apareceu
  function rosto(d, sub, area) {
    return '<li><button type="button" class="rosto" data-medico="' + d.id + '" data-area="' + esc(area) + '">' + cara(d, "rosto-foto") +
      "<strong>" + esc(curto(d.nome)).replace(/ (\S+)$/, "<br>$1") + "</strong><small>" + esc(sub) + "</small></button></li>";
  }
  function cartaoUnidade(u, i, classe) {
    return '<li class="filme filme-unidade ' + classe + '"><button type="button" class="filme-abre" data-unidade="' + i + '">' +
      '<img class="filme-foto" src="/img/' + u.foto + '.webp" alt="" style="object-position:' + u.pos + '" loading="lazy">' +
      '<span class="filme-t"><strong>' + u.nome + "</strong><small>" + u.curta + "</small></span></button>" +
      '<a class="filme-play filme-zap"' + link(u.zap) + ' aria-label="Chamar no WhatsApp: ' + u.nome + '">' + ico("zap") + "</a>" +
      '<a class="filme-play"' + link(u.rota) + ' aria-label="Traçar rota até ' + u.nome + '">' + ico("rota") + "</a></li>";
  }
  // linha de lista sem foto. tipo: "exame" ou "cir"; n: a posição na lista do dados.js
  function linhaItem(x, tipo, n) {
    return '<li><button type="button" class="item item-simples" data-' + tipo + '="' + n + '"><span class="item-t">' + esc(x.nome) + "<small>" + esc(x.curta) + "</small></span>" + ico("dir", "i-dir") + "</button></li>";
  }
  // uma lista por área, com o nome dela em cima; com "so", só aquela área e sem o nome.
  // No computador os exames ficam em três colunas que terminam juntas, e as cirurgias num cartão só
  // (duas no tablet em pé)
  var COLUNAS = [["Imagem", "Coração"], ["Olhos"], ["Laboratório", "Digestivo", "Cérebro e sono", "Pulmão"]];
  var DUAS = [["Imagem", "Coração", "Cérebro e sono", "Laboratório"], ["Olhos", "Digestivo", "Pulmão"]];
  function porArea(todos, tipo, so) {
    var areas = todos.map(function (x) { return x.area; }).filter(function (a, i, v) { return v.indexOf(a) === i; });
    function linhas(a) { return todos.map(function (x, n) { return !a || x.area === a ? linhaItem(x, tipo, n) : ""; }).join(""); }
    function quantos(a) { return todos.filter(function (x) { return x.area === a; }).length; }
    if (so) return '<ul class="grupo em-colunas" style="--col:3">' + linhas(so) + sobra(quantos(so)) + "</ul>";
    if (!PC.matches) return areas.map(function (a) { return "<h3>" + esc(a) + '</h3><ul class="grupo">' + linhas(a) + "</ul>"; }).join("");
    if (tipo === "cir") return '<ul class="grupo em-colunas">' + linhas() + sobra(todos.length) + "</ul>";
    var colunas = LARGO.matches ? COLUNAS : DUAS;
    var novas = areas.filter(function (a) { return !colunas.some(function (c) { return c.indexOf(a) >= 0; }); });
    return '<div class="colunas">' + colunas.map(function (c, n) {
      return '<div class="coluna">' + c.concat(n === colunas.length - 1 ? novas : []).filter(quantos).map(function (a) {
        return '<section class="area" style="flex:' + quantos(a) + ' 0 auto"><h3>' + esc(a) + '</h3><ul class="grupo">' + linhas(a) + "</ul></section>";
      }).join("") + "</div>";
    }).join("") + "</div>";
  }
  // no computador, o lugar que sobra na última linha da lista
  function sobra(n) { return n % (LARGO.matches ? 3 : 2) ? '<li class="so-pc"><a class="item"' + link(ZAP) + '><span class="item-foto vazia item-zap">' + ico("zap") + '</span><span class="item-t">Ficou com dúvida?<small>Chame no WhatsApp</small></span></a></li>' : ""; }
  function marca(c, comNome) {
    return c[1] ? '<img src="/img/convenios/' + c[1] + '" alt="' + (comNome ? "" : esc(c[0])) + '">' : "<b>" + c[0] + "</b>";
  }

  function desenhaGente() {
    var usados = [], ul = $("[data-gente]"), onde = ul.scrollLeft;
    ul.innerHTML = D.destaques.map(function (n) {
      var d = medicosDe(n).filter(function (x) { return x.foto && usados.indexOf(x) < 0; })[0];
      if (!d) return "";
      usados.push(d);
      return rosto(d, areaCurta(n), n);
    }).join("");
    ul.scrollLeft = onde;
    $("[data-p3-gente]").innerHTML = medicosDe("Oftalmologia").map(function (d) { return rosto(d, d.cidades.join(" e "), "Oftalmologia"); }).join("");
  }

  $("[data-marcas]").innerHTML = CONVENIOS_NO_INICIO.map(function (n) {
    return '<li><button type="button" class="marca-c" data-folha="convenios">' + marca(CONVENIOS.filter(function (c) { return c[0] === n; })[0]) +
      '<span class="so-leitor">: ver todos os convênios</span></button></li>';
  }).join("");
  $("[data-unidades]").innerHTML = UNIDADES.map(function (u, i) { return cartaoUnidade(u, i, "filme-largo"); }).join("") +
    '<li class="filme filme-largo"><a class="filme-abre" href="/passeio/"><img class="filme-foto" src="/img/dentro/f36.webp" alt="" style="object-position:0 40%" loading="lazy">' +
    '<span class="filme-play">' + ico("play") + '</span><span class="filme-t"><strong>Por dentro em 3D</strong><small>Ande pela clínica</small></span></a></li>';
  $("[data-unidades-dois]").innerHTML = UNIDADES.map(function (u, i) { return cartaoUnidade(u, i, ""); }).join("");
  function desenhaExames() { $("[data-exames]").innerHTML = porArea(D.exames, "exame"); }
  desenhaExames();
  $("[data-p3-temas]").innerHTML = D.olhos.map(function (o, n) {
    return '<li class="filme"><button type="button" class="filme-abre" data-tema="' + n + '"><img class="filme-foto" src="/app/slides/' + o.foto + '" alt="" style="object-position:' + o.pos + '" loading="lazy">' +
      '<span class="filme-t"><strong>' + esc(o.nome) + "</strong><small>" + esc(o.curta) + "</small></span></button></li>";
  }).join("");
  $("[data-p3-cir]").innerHTML = porArea(D.cirurgias, "cir", "Olhos");
  $("[data-p3-exa]").innerHTML = porArea(D.exames, "exame", "Olhos");

  // página do segundo slide: especialidades, cirurgias ou exames
  var serv = "esp";
  function mostraServicos() {
    $("[data-servicos]").innerHTML = serv === "cir" ? "<h2>Cirurgias e procedimentos</h2>" + porArea(D.cirurgias, "cir") : serv === "exa" ? porArea(D.exames, "exame")
      : '<ul class="grupo em-colunas">' + D.especialidades.map(function (e) { return linhaEsp(e); }).join("") + sobra(D.especialidades.length) + "</ul>";
    $$("[data-serv]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.serv === serv)); });
  }

  /* ------------------------------------------------------------ busca: pelo nome, pelo médico ou pelo que a especialidade trata */

  var q = $("#q"), lista = $("[data-resultado]"), ajuda = $("[data-ajuda]"), aba = "especialidades";
  var APELIDOS = { olho: "Oftalmologia", olhos: "Oftalmologia", vista: "Oftalmologia", dentista: "Odontologia", dente: "Odontologia", dentes: "Odontologia", oculista: "Oftalmologia", proctologista: "Coloproctologia", angiologista: "Cirurgia Vascular",
    varises: "Cirurgia Vascular", verruga: "Dermatologia", gravida: "Ginecologia e Obstetrícia", gestante: "Ginecologia e Obstetrícia", "pre-natal": "Ginecologia e Obstetrícia",
    rim: "Nefrologia", pulmao: "Pneumologia", peito: "Cardiologia", embacada: "Oftalmologia", tiroide: "Endocrinologia" };
  // palavras que não dizem nada sozinhas: "dor nas costas" procura "costas"
  var SOLTAS = /^(d[eoa]s?|n[oa]s?|em|[eoa]s?|com|pra|para|por|um|uma|meu|minha|dor|dores|dra?|doutora?|medic[oa]|exames?|cirurgias?|consulta|problemas?|doencas?|tratamento|tratar)$/;
  function palavras(t) { return t.replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(function (p) { return p.length > 1 && !SOLTAS.test(p); }); }

  // onde o termo aparece no começo de uma palavra ("pele" não acha "impele")
  function comeco(texto, termo) {
    return (" " + limpa(texto).replace(/[^a-z0-9]/g, " ")).indexOf(" " + termo.replace(/[^a-z0-9]/g, " "));
  }
  // quantas letras do começo batem: "cardiologista" e "cardiolo" acham Cardiologia, "pediatra" não traz Ortopedia
  function semelhanca(nome, t) {
    if (APELIDOS[t] === nome) return 99;
    if (/ /.test(t) && comeco(nome, t) < 0) return 0; // frase: só vale inteira. As palavras são tentadas uma a uma no mostra()
    var min = Math.min(t.length, Math.max(4, Math.ceil(t.length * .45))), maior = comeco(nome, t) >= 0 ? t.length : 0;
    limpa(nome).split(" ").forEach(function (p) {
      var n = 0;
      while (n < p.length && n < t.length && p[n] === t[n]) n++;
      if (n >= min && n > maior) maior = n;
    });
    return maior;
  }
  // o pedaço do texto em volta do termo, com ele marcado
  function trecho(texto, termo) {
    var i = comeco(texto, termo);
    if (i < 0) return "";
    var ini = Math.max(0, i - 26), fim = Math.min(texto.length, i + termo.length + 34);
    if (ini) ini = texto.indexOf(" ", ini) + 1;
    if (ini > i) ini = i;
    return (ini ? "…" : "") + esc(texto.slice(ini, i)) + "<mark>" + esc(texto.slice(i, i + termo.length)) + "</mark>" +
      esc(texto.slice(i + termo.length, fim)).replace(/\s\S*$/, "").replace(/[,;:.]$/, "") + (fim < texto.length ? "…" : "");
  }
  function linhaEsp(e, sub) {
    var f = rostoDe(e.nome), n = medicosDe(e.nome).length;
    return '<li><button type="button" class="item" data-esp="' + esc(e.nome) + '">' +
      (f ? cara(f, "item-foto") : '<span class="item-foto vazia"><img src="/img/simbolo.svg" alt=""></span>') +
      '<span class="item-t">' + esc(e.nome) + "<small>" + (sub || (n ? n + (n > 1 ? " profissionais" : " profissional") : "Marcada pelo WhatsApp")) + "</small></span>" + ico("dir", "i-dir") + "</button></li>";
  }
  function linhaMed(d) {
    return '<li><button type="button" class="item" data-medico="' + d.id + '">' + cara(d, "item-foto") + '<span class="item-t">' + esc(d.nome) +
      "<small>" + esc(d.esp.map(areaCurta).join(", ")) + "</small></span>" + ico("dir", "i-dir") + "</button></li>";
  }
  // o que não é médico, exame nem especialidade, mas tem lugar certo no app
  function atalhos() {
    var t = limpa(q.value.trim()), v = "";
    function linha(acao, icone, nome, sub) {
      v += '<li><button type="button" class="item" ' + acao + '><span class="item-foto vazia">' + ico(icone) + '</span><span class="item-t">' + nome + "<small>" + sub + "</small></span>" + ico("dir", "i-dir") + "</button></li>";
    }
    if (/(^| )(result|laudo)/.test(t)) linha('data-ir="exames"', "exame", "Resultado de exames", "Abrir no portal do paciente");
    if (/(^| )(conveni|planos?( |$))/.test(t) || (t.length > 3 && CONVENIOS.some(function (c) { return comeco(c[0], t) >= 0; }))) linha('data-folha="convenios"', "cartao", "Convênios", "Planos e cartões aceitos");
    return v;
  }
  function mostra(so) { // so: uma palavra da frase que não achou nada inteira
    var frase = typeof so !== "string", t = frase ? limpa(q.value.trim()).replace(/\s+/g, " ") : so, buscando = t.length >= 2, html, poucos = false, ps = palavras(t);
    if (!buscando) {
      html = aba === "medicos"
        ? D.medicos.slice().sort(function (a, b) { return semTitulo(a.nome).localeCompare(semTitulo(b.nome), "pt"); }).map(linhaMed).join("")
        : D.especialidades.map(function (e) { return linhaEsp(e); }).join("");
      html += sobra(aba === "medicos" ? D.medicos.length : D.especialidades.length);
    } else {
      var nomes = D.especialidades.map(function (e) { return { e: e, n: semelhanca(e.nome, t) }; })
        .filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
      var porNome = nomes.filter(function (x) { return x.n >= nomes[0].n - 2; }).map(function (x) { return x.e; });
      var porTexto = D.especialidades.filter(function (e) { return porNome.indexOf(e) < 0 && comeco(e.texto, t) >= 0; });
      var gente = D.medicos.filter(function (d) { return limpa(d.nome).indexOf(t) >= 0 || (ps.length && ps.every(function (p) { return comeco(semTitulo(d.nome), p) >= 0; })); });
      // exame ou cirurgia com o termo no nome vem antes da especialidade achada pelo texto; só nas outras palavras ("busca"), depois
      var acha = function (noNome) {
        return [[D.exames, "exame"], [D.cirurgias, "cir"]].reduce(function (v, l) {
          return v.concat(l[0].map(function (x, n) {
            var nome = comeco(x.nome, t) >= 0;
            return (noNome ? nome : !nome && comeco(x.busca || "", t) >= 0) ? linhaItem(x, l[1], n) : "";
          }).filter(Boolean));
        }, []);
      };
      var servicos = acha(true), parecidos = acha(false);
      html = porNome.map(function (e) { return linhaEsp(e); }).join("") + servicos.join("") +
        porTexto.map(function (e) { return linhaEsp(e, trecho(e.texto, t)); }).join("") + parecidos.join("") + gente.map(linhaMed).join("");
      if (/^(precos?|valor(es)?|quanto)( |$)/.test(t)) html = ""; // "preço" não é diagnóstico "precoce"
      poucos = !!(html || atalhos()) && porNome.length + servicos.length + porTexto.length + parecidos.length + gente.length < 5;
      if (!html && frase && ps.some(function (p) { return p.length > 3; }) && (ps.length > 1 || ps[0] !== t)) // a palavra mais comprida primeiro
        return ps.sort(function (a, b) { return b.length - a.length; }).some(function (p) { if (p.length < 4) return false; mostra(p); return !$(".nada", lista); });
      if (!html && t.length > 4 && /[aeo]s$/.test(t)) return mostra(t.slice(0, -1)); // "cataratas" acha catarata
      html = atalhos() + html;
      if (!html) html = '<li class="nada">Não achei nada com esse nome. Chame no <a' + link(ZAP) + ">WhatsApp</a> que a recepção te ajuda.</li>";
    }
    lista.innerHTML = html;
    ajuda.innerHTML = poucos ? '<ul class="grupo grupo-simples"><li><a class="item"' + link(ZAP) + ">" + ico("zap") + '<span class="item-t">Não era isso?<small>Chame no WhatsApp</small></span></a></li></ul>' : "";
    $(".abas").style.display = buscando ? "none" : "";
    lista.style.marginTop = buscando ? "16px" : "";
    $$("[data-lista]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lista === aba)); });
  }
  q.addEventListener("input", mostra);
  $("[data-form]").addEventListener("submit", function (e) { e.preventDefault(); q.blur(); });

  /* ------------------------------------------------------------ telas */

  var atual = cdTela(), rolagem = {}, slide = null; // slide: a foto de onde a página p2 ou p3 abriu
  function pagina(nome) { return /^p\d/.test(nome); }
  function fotoDe(nome) { return $("#tela-" + nome + " .capa-foto"); }
  function marcaBarra() {
    $$(".barra [data-ir]").forEach(function (b) {
      if (b.dataset.ir === (pagina(atual) ? "inicio" : atual === "medico" ? "buscar" : atual)) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }
  function ir(nome, semHistorico, img, semAnimar) {
    if (!ENDERECOS[nome]) return;
    if (nome === atual) {
      if (!semHistorico) window.scrollTo({ top: 0, behavior: QUIETO.matches ? "auto" : "smooth" });
      return;
    }
    var entra = pagina(nome) && img, sai = pagina(atual) && nome === "inicio" && slide;
    var de = entra ? img : sai && !semAnimar && window.scrollY < 80 ? fotoDe(atual) : null;
    rolagem[atual] = window.scrollY;
    if (!semHistorico) history.pushState({ tela: nome }, "", ENDERECOS[nome]); // antes de trocar, para o navegador guardar a rolagem certa
    if (entra) {
      if (slide) slide.parentNode.classList.remove("aberto");
      slide = img;
      slide.parentNode.classList.add("aberto");
    }
    raiz.classList.toggle("vt-pagina", !!de);
    transforma(de, function () {
      atual = nome;
      raiz.dataset.tela = nome;
      raiz.classList.remove("fundo");
      raiz.classList.toggle("sem-entrada", !!de && !entra); // na volta quem se move é a foto; o início já está no lugar
      document.title = TITULOS[nome];
      marcaBarra();
      window.scrollTo(0, entra ? 0 : rolagem[nome] || 0);
      tom();
      if (window.cdMedicos) window.cdMedicos.tela(nome);
      if (entra) $("#tela-" + nome + " .pagina-voltar").focus({ preventScroll: true });
      else if (sai) slide.parentNode.focus({ preventScroll: true });
    }, function () { return entra ? fotoDe(nome) : naTela(slide) ? slide : null; }, slide);
    if (entra && !document.startViewTransition) surge($("#tela-" + nome));
  }

  /* hora e bateria: claras em cima de foto escura, escuras em cima de foto clara */
  var corDoTopo = $("meta[name=theme-color]"), tons = {};
  function pinta(claro, cor) { raiz.classList.toggle("topo-claro", claro); corDoTopo.content = cor; }
  function tom() {
    if (raiz.classList.contains("agendando")) return pinta(false, "#F3F5F7");
    if (capa.hidden && raiz.classList.contains("fundo")) return pinta(true, "#22375A");
    if (capa.hidden && !pagina(atual) && atual !== "exames") return pinta(false, "#F3F5F7");
    var f = $(".capa-foto img:last-child", capa.hidden ? $("#tela-" + atual) : capa);
    if (!f) return pinta(true, "#4A8595");
    if (tons[f.src]) return pinta.apply(null, tons[f.src]);
    if (!f.complete || !f.naturalWidth) return f.addEventListener("load", tom, { once: true });
    // cor média da faixa de cima da foto
    var c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = 8; c.height = 1;
    x.drawImage(f, 0, 0, f.naturalWidth, f.naturalHeight * .07, 0, 0, 8, 1);
    var p = x.getImageData(0, 0, 8, 1).data, s = [0, 0, 0];
    for (var i = 0; i < 32; i++) if (i % 4 < 3) s[i % 4] += p[i] / 8;
    tons[f.src] = [s[0] * .299 + s[1] * .587 + s[2] * .114 < 150, "rgb(" + s.map(Math.round).join(",") + ")"];
    pinta.apply(null, tons[f.src]);
  }

  // "fundo": passou da foto. Muda a cor da hora e, nas páginas dos slides, traz a barra de baixo
  window.addEventListener("scroll", function () {
    if (atual !== "exames" && !pagina(atual)) return;
    var fundo = window.scrollY > innerHeight * .5;
    if (fundo !== raiz.classList.contains("fundo")) { raiz.classList.toggle("fundo", fundo); tom(); }
  }, { passive: true });

  /* slides do início: passam sozinhos de 4 em 4 segundos, sem parar (pedido de 30/12/2026). Cópias do primeiro e do segundo
     no fim da fila deixam a volta seguir para a frente: chegou numa cópia, a fila pula para o slide de verdade. A do terceiro
     fica fora da rolagem, antes do primeiro, só para a ponta dele aparecer (app.css): assim nada muda na tela na hora do pulo.
     Dedo no slide, página rolada, janela aberta ou outra tela: a contagem zera e espera */
  var slides = $("[data-slides]"), reais = [].slice.call(slides.children), bolinhas = $$("[data-bolinhas] i"), TOTAL = reais.length;
  var antesDele = 0, segura = false, tempo = 0, assenta = null; // antesDele: quantas cópias vêm antes do primeiro
  var TECLADO = window.CSS && CSS.supports && CSS.supports("selector(:focus-visible)"); // iPhone antigo não conhece, e daria erro
  function montaSlides() { // celular: 1 2 3 [1] [2], com a ponta do 3 fora da rolagem (app.css). Computador: [3] 1 2 3 [1] [2]
    $$("[data-copia]", slides).forEach(function (li) { li.remove(); });
    function copia(li, lugar, qual) {
      var c = li.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      c.setAttribute("data-copia", qual);
      c.firstElementChild.setAttribute("tabindex", "-1");
      slides.insertBefore(c, lugar);
    }
    antesDele = PC.matches ? 1 : 0;
    copia(reais[0], null, "1");
    copia(reais[1], null, "2");
    if (antesDele) copia(reais[TOTAL - 1], reais[0], "antes"); else copia(reais[TOTAL - 1], null, "3");
  }
  montaSlides();
  function passoSlide() { return slides.children[1].offsetLeft - slides.children[0].offsetLeft; }
  function ondeSlide() { return passoSlide() ? Math.round(slides.scrollLeft / passoSlide()) - antesDele : 0; }
  function vaiSlide(n, jeito) { slides.scrollTo({ left: passoSlide() * (n + antesDele), behavior: jeito }); }
  function voltaAoPrimeiro() {
    var n = ondeSlide();
    if (!segura && (n >= TOTAL || n < 0)) vaiSlide((n + TOTAL) % TOTAL, "instant");
  }
  slides.addEventListener("scroll", function () {
    if (!passoSlide()) return; // início escondido
    var n = (ondeSlide() + TOTAL) % TOTAL;
    bolinhas.forEach(function (b, i) { b.classList.toggle("ativa", i === n); });
    clearTimeout(assenta);
    assenta = setTimeout(voltaAoPrimeiro, 140);
  }, { passive: true });
  // no computador a fila começa uma casa para dentro; mudou a janela, o slide aberto continua no meio
  if (window.ResizeObserver) new ResizeObserver(function () {
    if (PC.matches && passoSlide()) vaiSlide(bolinhas.findIndex(function (b) { return b.classList.contains("ativa"); }), "instant");
  }).observe(slides);
  slides.addEventListener("touchstart", function () { segura = true; tempo = 0; }, { passive: true });
  ["touchend", "touchcancel"].forEach(function (ev) {
    slides.addEventListener(ev, function (e) {
      if (e.touches.length) return; // ainda tem outro dedo
      segura = false; tempo = 0;
      clearTimeout(assenta);
      assenta = setTimeout(voltaAoPrimeiro, 400);
    }, { passive: true });
  });
  // a fila andou no instante do toque: vale o slide que a pessoa estava vendo
  var saiu = null, quando = 0;
  slides.addEventListener("click", function (e) {
    var b = e.target.closest(".banner"), certo = saiu, n = b && [].indexOf.call(slides.children, b.parentNode) - antesDele;
    saiu = null;
    if (b && PC.matches && n !== ondeSlide()) { // clicou na ponta do vizinho: ele vem para o meio
      e.preventDefault();
      e.stopPropagation();
      return vaiSlide(n, "smooth");
    }
    if (!certo || !b || b === certo || Date.now() - quando > 600) return;
    e.preventDefault();
    e.stopPropagation();
    certo.click();
  }, true);
  function passaSlide(casas) {
    voltaAoPrimeiro();
    var n = ondeSlide();
    saiu = PC.matches ? null : $(".banner", reais[n % TOTAL]);
    quando = Date.now();
    vaiSlide(n + casas, "smooth");
  }
  $$("[data-passa]").forEach(function (b) { b.addEventListener("click", function () { tempo = 0; passaSlide(+b.dataset.passa); }); });
  if (!QUIETO.matches) setInterval(function () {
    var parado = segura || document.hidden || atual !== "inicio" || raiz.classList.contains("trava") || raiz.classList.contains("agendando") ||
      slides.getBoundingClientRect().bottom < 90 || (TECLADO && $(":focus-visible", slides)) || (PC.matches && $(".slides:hover"));
    tempo = parado ? 0 : tempo + 200;
    if (tempo >= 4000) { tempo = 0; passaSlide(1); }
  }, 200);

  /* ------------------------------------------------------------ tela cheia de médico e de unidade
     O id ("m:hallan-reis-trindade:Cardiologia" ou "u:0") fica no histórico, fora do endereço: o voltar do celular funciona
     e o nome do médico não aparece na URL. */

  var capa = $("#capa"), rola = $("[data-capa]"), quem = "", origemCapa = null, imgOrigem = null;
  capa.addEventListener("click", function (e) { if (e.target === capa) $("[data-voltar]").click(); }); // no computador, clicou fora da janela
  function play(h, i, t, extra) { return '<a class="play"' + link(h) + (extra || "") + '><span class="play-bola">' + ico(i) + "</span>" + t + "</a>"; }
  function linhaZap(h, t) { return '<a class="linha-cartao"' + link(h) + '><span class="bola zap">' + ico("zap") + "</span><span>" + t + "<strong>WhatsApp <span>" + NUMERO + "</span></strong></span></a>"; }
  var DESCE = '<button type="button" class="desce" data-desce>Ver mais' + ico("baixo") + "</button>";

  function htmlMedico(d, area) {
    var areas = area ? [area] : d.esp;
    var colegas = medicosDe(areas[0]).filter(function (x) { return x.id !== d.id; });
    // a foto pequena, que já está no celular, segura o lugar embaixo da grande enquanto ela baixa
    var embaixo = D.abertas.indexOf(d.id) >= 0 ? fotoGrande(d).replace(".jpg", "-p.jpg") : fotoPequena(d);
    var foto = d.foto
      ? '<div class="capa-foto"><img src="' + embaixo + '" alt=""><img src="' + fotoGrande(d) + '" alt=""></div>'
      : '<div class="sem-foto capa-iniciais" aria-hidden="true"><img src="/img/simbolo.svg" alt=""></div>';
    var agendar = ' data-agenda data-agenda-medico="' + d.id + '"' + (area ? ' data-especialidade="' + esc(NA_AGENDA[area] || area) + '"' : "");
    return '<div class="capa-topo">' + foto + '<div class="capa-texto"><h1 id="capa-t">' + esc(d.nome) + '</h1><p class="meta">' +
      d.esp.map(areaCurta).concat(d.cidades.join(" e ")).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</p>" +
      play(ZAP_AGENDAR, "agenda", "Agendar consulta", agendar) + DESCE + '</div></div><div class="capa-corpo">' +
      areas.map(function (n) { var e = especialidade(n); return e && e.texto ? "<h2>" + esc(n) + "</h2><p>" + e.texto + "</p>" : ""; }).join("") +
      (colegas.length ? "<h2>Também atende" + (colegas.length > 1 ? "m" : "") + ' na área</h2><ul class="gente">' + colegas.map(function (c) { return rosto(c, c.cidades.join(" e "), areas[0]); }).join("") + "</ul>" : "") +
      linhaZap(ZAP, "Ficou com dúvida?") + "</div>";
  }
  function htmlUnidade(u) {
    return '<div class="capa-topo"><div class="capa-foto capa-lugar"><img src="/img/' + u.foto + '.webp" alt="" style="object-position:' + u.capa + '"></div>' +
      '<div class="capa-texto"><h1 id="capa-t">' + u.nome + '</h1><p class="meta"><span>' + u.curta + "</span><span>8h às 18h</span></p>" +
      play(u.rota, "rota", "Traçar rota") + DESCE + '</div></div><div class="capa-corpo"><h2>Como falar e chegar</h2><p>' + u.rua + ", " + u.bairro + ".<br>" + u.hora + ".</p>" +
      (u.rota2 ? '<a class="linha-cartao"' + link(u.rota2) + '><span class="bola">' + ico("rota") + "</span><span>Entrada pela Avenida Treze<strong>Rota até a Portaria 2</strong></span></a>" : "") +
      linhaZap(u.zap, "Fale com a unidade") +
      (u.dentro.length ? '<h2>Por dentro</h2><ul class="fila album">' + u.dentro.map(function (f) { return '<li><img src="/img/' + f + '.webp" alt="" loading="lazy"></li>'; }).join("") +
        '</ul><a class="linha-cartao" href="/passeio/"><span class="bola">' + ico("cubo") + "</span><span>Conheça antes de vir<strong>Passeio em 3D</strong></span></a>" : "") + "</div>";
  }
  function pintaCapa(id) {
    var p = id.split(":");
    quem = id;
    rola.innerHTML = p[0] === "m" ? htmlMedico(conhecidos[p[1]], p[2]) : htmlUnidade(UNIDADES[+p[1]]);
    rola.scrollTop = 0;
    tom();
  }
  // rolou a tela cheia: a foto saiu do topo, então a hora fica clara sobre o azul
  rola.addEventListener("scroll", function () {
    var r = rola.scrollTop > 40;
    if (r === raiz.classList.contains("capa-rolou")) return;
    raiz.classList.toggle("capa-rolou", r);
    if (r) pinta(true, "#22375A"); else tom();
  }, { passive: true });

  // a foto do cartão cresce até virar a tela cheia (e encolhe de volta). Sem esse recurso, a tela só aparece
  function transforma(de, muda, para, pequena) {
    if (QUIETO.matches || !document.startViewTransition || !de) { raiz.classList.remove("vt-pagina"); muda(); return; }
    var p, troca;
    de.style.viewTransitionName = "foto";
    raiz.classList.toggle("vt-fecha", pequena !== de);
    raiz.classList.toggle("vt-redondo", !!pequena && pequena.matches(".rosto-foto, .item-foto"));
    troca = document.startViewTransition(function () {
      de.style.viewTransitionName = "";
      muda();
      p = para();
      if (p) p.style.viewTransitionName = "foto";
    });
    troca.ready.catch(function () { /* o navegador pulou a animação; a tela já trocou */ });
    troca.finished.then(function () { if (p) p.style.viewTransitionName = ""; raiz.classList.remove("vt-pagina"); });
  }
  function surge(el) {
    el.classList.add("surge");
    setTimeout(function () { el.classList.remove("surge"); }, 700);
  }
  function naTela(el) {
    if (!el || !document.contains(el)) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  }
  function abreCapa(id, img, semHistorico) {
    var fechada = capa.hidden, p = id.split(":");
    if (p[0] === "m" && !conhecidos[p[1]]) return; // médico do histórico que não está mais na lista
    if (p[0] === "m" && PC.matches && window.cdMedicos) return window.cdMedicos.abre(p[1], p[2], img, semHistorico); // no computador, a página dele
    if (fechada) { origemCapa = document.activeElement; imgOrigem = img; }
    if (!semHistorico) history.pushState({ tela: atual, folha: folhaAberta(), capa: id }, "");
    transforma(fechada && naTela(img) ? img : null, function () {
      capa.hidden = false;
      pintaCapa(id);
      raiz.classList.add("trava");
      $(".capa-voltar").focus({ preventScroll: true });
    }, function () { return $(".capa-foto", capa); }, img);
    if (fechada && !(document.startViewTransition && img)) surge(capa);
  }
  function fechaCapa(semAnimar) {
    if (capa.hidden) return;
    var volta = imgOrigem;
    transforma(!semAnimar && rola.scrollTop < 80 ? $(".capa-foto", capa) : null, function () {
      capa.hidden = true;
      quem = "";
      raiz.classList.remove("capa-rolou");
      if (!folhaAberta()) raiz.classList.remove("trava");
      tom();
    }, function () { return naTela(volta) ? volta : null; }, volta);
    if (origemCapa && document.contains(origemCapa)) origemCapa.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------ folha que sobe de baixo */

  var folha = $("#folha"), corpo = $(".folha-corpo"), miolo = $("[data-miolo]"), origem = null;
  var abriu = 0;
  function folhaAberta() { return !folha.hidden && folha.classList.contains("aberta"); }
  function abre(html) {
    if (!folhaAberta()) {
      origem = document.activeElement;
      history.pushState({ tela: atual, folha: true }, "");
    }
    miolo.innerHTML = html;
    abriu = Date.now();
    folha.hidden = false;
    miolo.scrollTop = 0; // só vale com a folha já à mostra
    raiz.classList.add("trava");
    void corpo.offsetWidth; // desenha a folha embaixo antes de subir
    folha.classList.add("aberta");
    $(".folha-x").focus({ preventScroll: true });
  }
  function fecha(semHistorico) {
    if (!folhaAberta()) return;
    folha.classList.remove("aberta");
    corpo.style.transform = "";
    if (capa.hidden) raiz.classList.remove("trava");
    setTimeout(function () { if (!folha.classList.contains("aberta")) folha.hidden = true; }, 400);
    if (origem && document.contains(origem)) origem.focus({ preventScroll: true });
    if (!semHistorico && history.state && history.state.folha) history.back();
  }

  function ctaZap() { return '<div class="cta"><a' + link(ZAP) + ">" + ico("zap") + "Chamar no WhatsApp</a></div>"; }
  // agendar on-line, com o WhatsApp do lado. Especialidade sem ninguém na agenda só tem o WhatsApp
  function ctaAgendar(nome) {
    if (!medicosDe(nome).length) return ctaZap();
    return '<div class="cta"><a href="' + ZAP_AGENDAR + '" data-agenda data-especialidade="' + esc(NA_AGENDA[nome] || nome) + '">Agendar consulta</a>' +
      '<a class="redonda zap"' + link(ZAP) + ' aria-label="Chamar no WhatsApp">' + ico("zap") + "</a></div>";
  }
  function folhaEsp(nome) {
    var e = especialidade(nome), m = medicosDe(nome);
    if (!e) return;
    if (PC.matches && window.cdMedicos) return window.cdMedicos.escolhe(nome); // no computador, a lista de quem atende, com os horários
    abre('<h2 id="folha-t">' + esc(e.nome) + "</h2>" + (e.texto ? "<p>" + e.texto + "</p>" : "") + (m.length
      ? '<h3>Quem atende</h3><ul class="gente">' + m.map(function (d) { return rosto(d, d.cidades.join(" e "), nome); }).join("") + "</ul>"
      : "<p>Essa especialidade é marcada pelo WhatsApp.</p>") + ctaAgendar(nome));
  }
  function folhaExame(x) {
    abre('<h2 id="folha-t">' + esc(x.nome) + "</h2><p>" + esc(x.texto) + "</p><p>Para saber a unidade, o preparo e os horários, chame no WhatsApp.</p>" + ctaZap());
  }
  function folhaCirurgia(x) { // e o que o centro oftalmológico trata: os dois começam pela consulta
    abre('<h2 id="folha-t">' + esc(x.nome) + "</h2><p>" + esc(x.texto) + "</p><p>O primeiro passo é a consulta: o " + (x.esp === "Odontologia" ? "dentista" : "médico") + " examina e diz o que é indicado para você.</p>" + (x.zap ? ctaZap() : ctaAgendar(x.esp))); // zap: quem faz não está na agenda do site
  }
  function folhaConvenios() {
    abre('<h2 id="folha-t">Convênios aceitos</h2><p>Na hora de agendar, a equipe confirma a cobertura do seu plano.</p><ul class="planos">' +
      CONVENIOS.map(function (c) { return '<li class="marca-c">' + marca(c, true) + "<span>" + c[0] + "</span></li>"; }).join("") + "</ul>");
  }

  // arrastar para baixo fecha
  var pega = $("[data-pega]"), inicioY = null;
  pega.addEventListener("pointerdown", function (e) { inicioY = e.clientY; corpo.style.transition = "none"; pega.setPointerCapture(e.pointerId); });
  pega.addEventListener("pointermove", function (e) { if (inicioY !== null) corpo.style.transform = "translateY(" + Math.max(0, e.clientY - inicioY) + "px)"; });
  ["pointerup", "pointercancel"].forEach(function (ev) {
    pega.addEventListener(ev, function (e) {
      if (inicioY === null) return;
      var d = e.clientY - inicioY;
      inicioY = null;
      corpo.style.transition = "";
      corpo.style.transform = "";
      if (ev === "pointerup" && d > 90) fecha();
    });
  });

  /* ------------------------------------------------------------ janela de agendar (js/agenda.js)
     Ela prende a rolagem no <html> ao abrir, solta ao fechar e diz em data-passo onde está. Cada passo para a frente
     entra no histórico, então o voltar do celular desfaz um por vez, e no primeiro fecha a janela, sem sair do site. */

  var agenda = $(".ag"), trilha = []; // trilha: os passos abertos, um para cada entrada {agenda: n} no histórico
  function agendando() { return !agenda.hidden && raiz.style.overflow === "hidden"; }
  function passo() { return +agenda.getAttribute("data-passo"); }
  function acompanhaAgenda() {
    var aberta = agendando(), s = history.state || {}, n = trilha.length, p = passo();
    if (aberta !== raiz.classList.contains("agendando")) { raiz.classList.toggle("agendando", aberta); tom(); }
    if (!aberta) { // fechou no X: sai do histórico tudo o que era dela
      trilha = [];
      if (n && s.agenda) history.go(-s.agenda);
    } else if (!n) {
      trilha = [p];
      if (s.folha && !s.capa) history.replaceState({ tela: atual, agenda: 1 }, ""); // veio da folha, que fechou
      else history.pushState({ tela: atual, agenda: 1 }, "");
    } else if (trilha[n - 1] < 0) { // a lista de médicos acabou de chegar: ainda é a primeira tela
      trilha[n - 1] = p;
    } else if (p > trilha[n - 1]) {
      trilha.push(p);
      history.pushState({ tela: atual, agenda: n + 1 }, "");
    } else if (p < trilha[n - 1]) { // Voltar da própria janela
      while (trilha.length > 1 && trilha[trilha.length - 2] >= p) trilha.pop();
      trilha[trilha.length - 1] = p;
      if (trilha.length < n) history.go(trilha.length - n);
    }
  }
  // espera o clique terminar: o mesmo toque que abre a janela também fecha a folha
  var olho = new MutationObserver(function () { setTimeout(acompanhaAgenda, 0); });
  olho.observe(raiz, { attributes: true, attributeFilter: ["style"] });
  olho.observe(agenda, { attributes: true, attributeFilter: ["data-passo"] });

  function voltaNaAgenda(n) { // n: em que entrada da trilha o voltar do celular parou (0 = antes da janela)
    if ($(".ag-marcando:not([hidden])", agenda)) return history.pushState({ tela: atual, agenda: trilha.length }, ""); // marcando: espera
    if (!n || agenda.classList.contains("is-feito")) {
      if (!n) trilha = [];
      return $(".ag-fechar", agenda).click();
    }
    trilha.length = Math.min(n, trilha.length);
    for (var i = 0; i < 7 && passo() > trilha[trilha.length - 1]; i++) $(".ag-voltar", agenda).click();
  }

  /* ------------------------------------------------------------ toques, teclado e voltar do celular */

  document.addEventListener("click", function (e) {
    if (e.composedPath().indexOf(agenda) >= 0) return; // pelo caminho: ela redesenha a lista e o botão tocado já saiu da página
    var t = e.target.closest("[data-ir],[data-esp],[data-medico],[data-unidade],[data-exame],[data-cir],[data-tema],[data-folha],[data-fechar],[data-voltar],[data-volta-pagina],[data-desce],[data-lista],[data-serv],[data-agenda]");
    if (!t) return;
    if (folha.contains(t) && Date.now() - abriu < 500) return e.preventDefault(); // segundo toque de um toque duplo
    if (t.hasAttribute("data-agenda")) { if (folha.contains(t)) fecha(true); return; } // quem abre a janela é o agenda.js
    if (t.hasAttribute("data-fechar")) return fecha();
    if (t.hasAttribute("data-voltar")) return history.state && history.state.capa ? history.back() : fechaCapa();
    if (t.hasAttribute("data-desce")) return t.closest(".capa-topo").nextElementSibling.scrollIntoView({ behavior: QUIETO.matches ? "auto" : "smooth", block: "start" });
    if (t.hasAttribute("data-volta-pagina")) return history.state && history.state.tela === atual ? history.back() : ir("inicio");
    if (t.dataset.lista) { aba = t.dataset.lista; return mostra(); }
    if (t.dataset.serv) { serv = t.dataset.serv; return mostraServicos(); }
    if (t.dataset.esp) return folhaEsp(t.dataset.esp);
    if (t.dataset.medico) return abreCapa("m:" + t.dataset.medico + (t.dataset.area ? ":" + t.dataset.area : ""), $("img", t));
    if (t.dataset.unidade) return abreCapa("u:" + t.dataset.unidade, $("img", t));
    if (t.dataset.exame) return folhaExame(D.exames[t.dataset.exame]);
    if (t.dataset.cir) return folhaCirurgia(D.cirurgias[t.dataset.cir]);
    if (t.dataset.tema) return folhaCirurgia(D.olhos[t.dataset.tema]);
    if (t.dataset.folha) return folhaConvenios();
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // abrir em outra aba
    e.preventDefault();
    if (t.dataset.aba) { aba = t.dataset.aba; q.value = ""; mostra(); }
    ir(t.dataset.ir, false, t.matches(".banner") && $("img", t));
    if (t.dataset.ir === "buscar" && window.cdMedicos) window.cdMedicos.tudo();
  });
  // a foto grande começa a baixar já no toque
  document.addEventListener("pointerdown", function (e) {
    var t = e.target.closest("[data-medico],.banner[data-ir]"), d = t && conhecidos[t.dataset.medico];
    if (d && d.foto) new Image().src = fotoGrande(d);
    if (t && t.dataset.ir) $("img", fotoDe(t.dataset.ir)).loading = "eager";
  }, { passive: true });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || agendando()) return;
    if (!capa.hidden) $("[data-voltar]").click(); else fecha();
  });
  window.addEventListener("popstate", function (e) {
    var s = e.state || {};
    if (agendando()) { if ((s.agenda || 0) < trilha.length) voltaNaAgenda(s.agenda || 0); return; }
    if (s.agenda || (s.folha && !s.capa && !folhaAberta())) return history.back(); // avançou para uma janela que já fechou
    if (s.capa) { if (s.capa !== quem) abreCapa(s.capa, null, true); return; }
    fechaCapa(e.hasUAVisualTransition); // no gesto de voltar o próprio celular já anima
    if (!s.folha) fecha(true);
    if (window.cdMedicos) window.cdMedicos.estado(s);
    ir(cdTela(), true, null, e.hasUAVisualTransition);
  });

  /* ------------------------------------------------------------ mudou de celular para tela grande, ou o contrário: refaz o que muda */

  function refazListas() { desenhaExames(); mostraServicos(); mostra(); }
  if (PC.addEventListener) { // iPhone antigo não tem
    PC.addEventListener("change", function () { refazListas(); montaSlides(); if (window.cdMedicos) window.cdMedicos.mudou(); });
    LARGO.addEventListener("change", refazListas);
  }

  /* ------------------------------------------------------------ começo */

  // o que o medicos.js usa daqui
  window.cdApp = {
    $: $, $$: $$, esc: esc, limpa: limpa, ico: ico, link: link, chave: chave, areaCurta: areaCurta, cara: cara, rosto: rosto, marca: marca,
    fotoGrande: fotoGrande, fotoPequena: fotoPequena, medicosDe: medicosDe, especialidade: especialidade, nomeNoSite: nomeNoSite, conhecidos: conhecidos,
    D: D, UNIDADES: UNIDADES, CONVENIOS: CONVENIOS, NA_AGENDA: NA_AGENDA, ZAP: ZAP, ZAP_AGENDAR: ZAP_AGENDAR, PC: PC, LARGO: LARGO, QUIETO: QUIETO,
    api: /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? "http://127.0.0.1:3100/api/" : raiz.getAttribute("data-agenda-api"),
    enderecos: ENDERECOS, ir: ir, transforma: transforma, naTela: naTela,
    atual: function () { return atual; },
    guardaRolagem: function () { rolagem[atual] = window.scrollY; },
    poeTela: function (nome, y) { // troca a tela sem passar pelo ir()
      atual = nome;
      raiz.dataset.tela = nome;
      raiz.classList.remove("fundo", "sem-entrada");
      document.title = TITULOS[nome];
      marcaBarra();
      window.scrollTo(0, y);
      tom();
    },
  };
  raiz.dataset.tela = atual;
  marcaBarra();
  if (location.hash === "#medicos") aba = "medicos"; // o "Ver todos" do Meus agendamentos
  desenhaGente();
  mostra();
  mostraServicos();
  tom();
  var antes = history.state || {}; // recarregou, ou voltou de outra página
  if (antes.capa) abreCapa(antes.capa, null, true);
  if (antes.agenda) history.go(-antes.agenda);
  else if (antes.folha && !antes.capa) history.back();
  if (location.hash === "#convenios" && !antes.folha) folhaConvenios();
  if (location.hash === "#cardfacil") $(".cartao-cf").scrollIntoView({ block: "center" });
  atualizaMedicos();
  // com a página pronta, já baixa a foto da tela de exames, que é a mais usada, e as dos slides e das páginas deles
  // (menos para quem economiza dados)
  window.addEventListener("load", function () {
    setTimeout(function () {
      if (navigator.connection && navigator.connection.saveData) return;
      $$("#tela-exames img, .slides img" + (PC.matches ? "" : ", .tela-foto .capa-foto img")).forEach(function (i) { i.loading = "eager"; });
    }, 1000);
  });
})();
