/* Clínica Dias no celular: "Meus agendamentos". A pessoa entra com CPF e data de nascimento (os do cadastro na clínica) e
   vê as próximas consultas e o histórico. Consulta dá para remarcar ou cancelar aqui; exame e cirurgia, só pelo WhatsApp.
   As chamadas são as mesmas do js/meus-agendamentos.js, que é a página do computador: mudou a agenda, mude nos dois.
   A sessão (um código aleatório do servidor) fica no sessionStorage: some ao fechar a aba e vence em 30 minutos sem uso. */
(function () {
  "use strict";

  var raiz = document.documentElement;
  var API = raiz.getAttribute("data-agenda-api");
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) API = "http://127.0.0.1:3100/api/";
  var CHAVE = "cd-meus";
  var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var SEMANA_LONGA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  var SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  // a mensagem pronta do WhatsApp nunca leva dado da consulta
  var ZAP = "https://wa.me/553138496156?text=" + encodeURIComponent("Olá! Vim pelo site da Clínica Dias.");
  var FORA = ' target="_blank" rel="noopener"';
  var ROTAS = {
    ipatinga: "https://www.google.com/maps/dir/?api=1&destination=Avenida%20Brasil%2C%20700%20-%20Igua%C3%A7u%2C%20Ipatinga%20-%20MG",
    timoteo: "https://www.google.com/maps/dir/?api=1&destination=Rua%20Cento%20e%20Vinte%20e%20Oito%2C%2014%20-%20Santa%20Maria%2C%20Tim%C3%B3teo%20-%20MG",
    portaria2: "https://www.google.com/maps/dir/?api=1&destination=-19.5428745%2C-42.6299178", // na frente da escada da Avenida Treze
  };
  // o que o servidor faz de verdade, na ordem, e até que segundo cada parte costuma levar
  var PASSOS = [[0, "Cadastro conferido"], [9, "Procurando na agenda"], [14, "Conferindo as unidades"], [Infinity, "Colocando em ordem"]];
  var POUCAS = 5; // quantas do histórico aparecem antes do "Ver todas"

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  // "WhatsApp (31) 3849-6156" dentro de um aviso vira link
  function comZap(t) { return esc(t).replace(/WhatsApp(?: \(31\) 3849-6156)?/, function (w) { return '<a class="junto" href="' + ZAP + '"' + FORA + ">" + w + "</a>"; }); }
  function limpa(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function ico(n, c) { return '<svg class="i ' + (c || "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }

  /* ------------------------------------------------------------ médicos: o rosto e o nome certo, que já estão no site */

  var nomes = {}, fotos = {};
  function chave(nome) { return limpa(nome).replace(/^(dra?|sra?)\.?\s+/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  (window.DADOS ? DADOS.medicos : []).forEach(function (m) { nomes[chave(m.nome)] = m.nome; });
  (window.DADOS ? DADOS.fotos : []).forEach(function (f) { fotos[f] = true; });
  function nomeDe(a) { return nomes[chave(a.medico)] || a.medico || "Clínica Dias"; }
  // a agenda escreve "Consulta cardiologia"
  function oQue(a) {
    var p = a.procedimento || a.especialidade || "";
    return limpa(p) === "consulta " + limpa(a.especialidade) ? "Consulta de " + a.especialidade.toLowerCase() : p;
  }
  function cara(a, classe) {
    var id = chave(a.medico), p = nomeDe(a).replace(/^(Dra?|Sra?)\.\s*/i, "").split(" ");
    if (fotos[id]) return '<img class="' + classe + '" src="/app/medicos/p/' + id + '.jpg?v=2" alt="" loading="lazy">';
    return '<span class="sem-foto ' + classe + '" aria-hidden="true">' + esc((p[0] || "")[0] + (p.length > 1 ? p[p.length - 1][0] : "")) + "</span>";
  }

  /* ------------------------------------------------------------ datas e unidades */

  function dia(iso) { var p = String(iso).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function hora(h) { return esc(String(h || "").slice(0, 5)); }
  function diaMes(iso) { var d = dia(iso); return d.getDate() + " de " + MESES_LONGOS[d.getMonth()]; }
  function dataLonga(iso) { return SEMANA_LONGA[dia(iso).getDay()] + ", " + diaMes(iso); }
  function quando(data, h) { return '<span class="junto">' + dataLonga(data) + ',</span> <span class="junto">às ' + hora(h) + "</span>"; }

  var unidades = {}; // o nome e o endereço são os do agenda.js; unidade que não está lá usa os da agenda
  fetch(API + "unidades", { headers: { Accept: "application/json" } }).then(function (r) { return r.json(); }).then(function (j) {
    var u = j.unidades || {};
    if (Array.isArray(u)) u.forEach(function (x) { unidades[x.id] = x; }); else unidades = u;
    if (S.proximas) pintaProximas();
  }).catch(function () {});
  function unidade(a) { return (window.cdUnidades || {})[a.unidade_id] || unidades[a.unidade_id] || { nome: a.unidade, endereco: "" }; }
  function rota(nome) {
    var onde = /ipatinga/i.test(nome) ? ROTAS.ipatinga : /portaria (2|ii)$/i.test(nome) ? ROTAS.portaria2 : /tim[oó]teo/i.test(nome) ? ROTAS.timoteo : "";
    return onde && '<a class="onde-ir" href="' + onde + '"' + FORA + ">" + ico("rota") + 'Como chegar<span class="so-leitor"> (abre o mapa)</span></a>';
  }

  /* ------------------------------------------------------------ conversa com a agenda */

  var S = { sessao: ler(), proximas: null, historico: null, tudo: false, desde: 0 }, relogio = null;
  function ler() { try { return JSON.parse(sessionStorage.getItem(CHAVE) || "null"); } catch (e) { return null; } }
  function gravar(v) {
    try { if (v) sessionStorage.setItem(CHAVE, JSON.stringify(v)); else sessionStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento: vale enquanto a página estiver aberta */ }
  }
  // os avisos do servidor (agenda/servidor.py) ainda dizem "ligue para (31) 3849-6156": na tela viram WhatsApp
  function semLigar(t) {
    return String(t).replace(/(l)igue para (?=\(31\) 3849-6156)/gi, function (tudo, l) { return (l === "L" ? "Chame" : "chame") + " no WhatsApp "; });
  }
  var uso = Date.now(), VENCEU = "Sua sessão terminou. Entre de novo para ver as suas consultas.";
  // passou dos 30 minutos sem uso: a lista sai da tela sozinha. Com a janela de agendar aberta, espera ela fechar
  function venceu() { if (S.sessao && Date.now() - uso > 18e5 && !$(".ag.is-open")) sair(VENCEU); }
  document.addEventListener("visibilitychange", venceu);
  setInterval(venceu, 3e4);
  function pedir(metodo, caminho, corpo) {
    var h = { Accept: "application/json" }, dono = S.sessao;
    if (corpo) h["Content-Type"] = "application/json";
    uso = Date.now();
    if (dono) h.Authorization = "Bearer " + dono.token;
    function confere() { if (dono && S.sessao !== dono) throw new Error("sessao"); } // quem pediu já saiu: a resposta não entra na tela de outra pessoa
    return fetch(API + caminho, { method: metodo, headers: h, body: corpo ? JSON.stringify(corpo) : undefined }).catch(function () {
      confere();
      var e = new Error("Sem conexão com a agenda. Confira a internet e tente de novo.");
      e.semResposta = true;
      throw e;
    }).then(function (r) {
      return r.json().catch(function () { return { erro: "A agenda está fora do ar agora. Tente mais tarde ou chame no WhatsApp." }; }).then(function (j) {
        confere();
        if (r.status === 401 && S.sessao) { sair(VENCEU); throw new Error("sessao"); }
        if (!r.ok || j.erro) throw new Error(j.erro ? semLigar(j.erro) : "Algo deu errado. Tente de novo.");
        return j;
      });
    });
  }

  /* ------------------------------------------------------------ telas: entrada, espera e lista */

  var form = $("[data-form]"), erro = $("[data-erro]"), botao = $("button", form);
  var titulo = $("#ma-t"), ola = $("#ma-ola"), aviso = $("[data-aviso]"), caixa = $("[data-proximas]"), passadas = $("[data-historico]"), gente = $("[data-gente]");
  function tela(qual) { // "entrar", "espera" ou "lista"
    raiz.classList.toggle("ma-dentro", qual !== "entrar");
    raiz.classList.toggle("ma-lista", qual === "lista");
    raiz.classList.toggle("azul", qual !== "lista");
    raiz.setAttribute("data-tela", qual === "lista" ? "dentro" : "entrar");
    titulo.textContent = qual === "espera" ? "Buscando as suas consultas" : "Meus agendamentos";
    if (window.cdTema) cdTema(qual === "lista" ? "#F3F5F7" : "#B39E8D");
  }
  // troca suave entre a entrada e a lista, onde o celular sabe fazer
  function troca(muda) {
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(muda).ready.catch(function () { /* o navegador pulou a animação; a tela já trocou */ }); else muda();
  }
  function mostraErro(t, campo) {
    erro.hidden = !t;
    erro.innerHTML = comZap(t || "");
    if (campo) campo.focus();
  }

  // o cursor fica depois do mesmo número em que estava: dá para corrigir no meio
  function mascara(campo, tamanho, fn) {
    campo.addEventListener("input", function () {
      var antes = campo.value.slice(0, campo.selectionStart).replace(/\D/g, "").length, i = 0;
      campo.value = fn(campo.value.replace(/\D/g, "").slice(0, tamanho));
      while (i < campo.value.length && antes > 0) if (/\d/.test(campo.value[i++])) antes--;
      if (document.activeElement === campo) campo.setSelectionRange(i, i);
      if (!erro.hidden) mostraErro("");
    });
    // colou o número inteiro com espaço ou texto junto ("CPF: 123…"): o maxlength cortaria o fim
    campo.addEventListener("paste", function (e) {
      var d = ((e.clipboardData && e.clipboardData.getData("text")) || "").replace(/\D/g, "");
      if (d.length < tamanho) return;
      e.preventDefault();
      campo.value = fn(d.slice(0, tamanho));
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  function cpfBonito(d) { return d.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2"); }
  mascara(form.cpf, 11, cpfBonito);
  mascara(form.nascimento, 8, function (d) { return d.replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2})\/(\d{2})(\d)/, "$1/$2/$3"); });
  form.cpf.addEventListener("input", function () { if (form.cpf.value.length === 14 && form.cpf.selectionStart === 14 && !form.nascimento.value) form.nascimento.focus(); }); // CPF completo: já pula para a data
  try { form.cpf.value = cpfBonito((sessionStorage.getItem("cd-cpf") || "").replace(/\D/g, "").slice(0, 11)); } catch (e) { /* sem armazenamento */ }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var cpf = form.cpf.value.replace(/\D/g, ""), nasc = form.nascimento.value;
    if (cpf.length !== 11) return mostraErro("Digite os 11 números do CPF.", form.cpf);
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(nasc)) return mostraErro("Digite a data de nascimento como dia/mês/ano, por exemplo 05/03/1958.", form.nascimento);
    var campos = window.cdCampos; // do agenda.js
    if (campos && !campos.cpf(cpf)) return mostraErro("Confira o CPF: algum número não bate.", form.cpf);
    if (campos && !campos.nascimento(nasc)) return mostraErro("Confira a data de nascimento.", form.nascimento);
    mostraErro("");
    botao.disabled = true;
    botao.textContent = "Conferindo…";
    pedir("POST", "meus/entrar", { cpf: cpf, nascimento: nasc }).then(function (j) {
      S.sessao = { token: j.token, nome: j.primeiro_nome };
      gravar(S.sessao);
      form.nascimento.value = "";
      if (document.activeElement) document.activeElement.blur(); // recolhe o teclado
      carregar();
    }).catch(function (x) { mostraErro(x.message); }).then(function () {
      botao.disabled = false;
      botao.textContent = "Ver minhas consultas";
    });
  });

  function sair(msg) {
    clearInterval(relogio);
    S.sessao = S.proximas = S.historico = null;
    S.tudo = false;
    gravar(null);
    form.reset(); // o CPF não fica escrito para quem pegar o aparelho depois
    try { sessionStorage.removeItem("cd-cpf"); } catch (e) { /* sem armazenamento */ }
    fecha();
    troca(function () { tela("entrar"); window.scrollTo(0, 0); avisa(""); caixa.innerHTML = passadas.innerHTML = ""; mostraErro(msg || ""); });
  }
  $("[data-sair]").addEventListener("click", function () {
    pedir("POST", "meus/sair", {}).catch(function () {});
    sair();
  });

  /* ------------------------------------------------------------ buscar */

  function segundos() { return (Date.now() - S.desde) / 1000; }
  function pintaPassos() {
    var t = segundos(), agora = 1;
    while (agora < PASSOS.length - 1 && t >= PASSOS[agora][0]) agora++;
    $("[data-passos]").innerHTML = PASSOS.map(function (p, i) {
      return '<li class="' + (i < agora ? "feito" : i === agora ? "agora" : "") + '">' + p[1] + "</li>";
    }).join("");
    $("[data-tempo]").textContent = t > 25 ? "Está demorando mais que o normal. Aguarde mais um pouco." : "Costuma levar uns 15 segundos.";
  }
  // calado: a lista continua na tela enquanto a agenda responde (depois de remarcar, cancelar ou marcar uma nova)
  function carregar(calado) {
    if (!calado) {
      S.proximas = S.historico = null;
      S.desde = Date.now();
      tela("espera");
      pintaPassos();
      clearInterval(relogio);
      relogio = setInterval(pintaPassos, 500);
      titulo.focus({ preventScroll: true });
    }
    pedir("GET", "meus/agendamentos?periodo=proximos").then(function (j) {
      S.proximas = j.agendamentos;
      if (calado) { pintaProximas(); pintaHistorico(); } else mostraLista();
    }).catch(function (x) {
      if (x.message === "sessao") return;
      if (!calado) return mostraLista(x.message);
      var marcou = $("[data-atualiza]", caixa);
      if (marcou) { marcou.textContent = "Ela aparece aqui assim que a agenda responder. Se demorar, recarregue a página."; return; }
      S.proximas.forEach(function (a) { a.espera = false; });
      pintaProximas();
    });
    pedir("GET", "meus/agendamentos?periodo=historico").then(function (j) { S.historico = j.agendamentos; }).catch(function (x) {
      if (x.message !== "sessao" && !S.historico) S.historico = "falhou";
    }).then(function () { if (S.sessao && S.proximas) pintaHistorico(); });
  }
  function mostraLista(falha) {
    clearInterval(relogio);
    troca(function () {
      ola.textContent = S.sessao.nome ? "Olá, " + S.sessao.nome : "Suas consultas";
      pintaProximas(falha);
      pintaHistorico();
      tela("lista");
      window.scrollTo(0, 0);
      if (!$(".ag.is-open")) ola.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------ lista */

  function selo(a) {
    if (a.status_id === 1 || !a.status) return "";
    return '<span class="selo' + (a.status_id === 7 || a.status_id === 3 ? " selo-ok" : "") + '">' + esc(a.status) + "</span>";
  }
  function cartao(a, i) {
    var u = unidade(a), zap = '<a href="' + ZAP + '"' + FORA + ">" + ico("zap") + (a.pode_cancelar ? "Remarcar" : "Alterar pelo WhatsApp") + "</a>";
    return '<article class="consulta' + (i ? "" : " consulta-primeira") + '" data-id="' + esc(a.id) + '"><div class="consulta-quem">' + cara(a, "rosto-foto") +
      "<div><strong>" + esc(nomeDe(a)) + "</strong><small>" + esc(oQue(a)) + (a.procedimento && a.especialidade && limpa(a.procedimento).indexOf(limpa(a.especialidade)) < 0 ? " · " + esc(a.especialidade) : "") + "</small>" + selo(a) + "</div></div>" +
      '<div class="consulta-quando"><span>' + SEMANA_LONGA[dia(a.data).getDay()] + "<br>" + diaMes(a.data) + '</span><b><span class="so-leitor">às </span>' + hora(a.hora) + "</b></div>" +
      (u.nome ? '<div class="consulta-onde">' + esc(u.nome) + (u.endereco ? "<small>" + esc(u.endereco) + "</small>" : "") + rota(u.nome) + "</div>" : "") +
      (a.espera ? '<p class="consulta-espera">Atualizando na agenda da clínica…</p></article>' : '<div class="consulta-pe">' + (a.pode_cancelar
        ? (a.pode_remarcar ? '<button type="button" data-acao="remarcar">Remarcar<span class="so-leitor"> com ' + esc(nomeDe(a)) + "</span></button>" : zap) + '<button type="button" data-acao="cancelar">Cancelar<span class="so-leitor"> com ' + esc(nomeDe(a)) + "</span></button>"
        : zap) + "</div></article>");
  }
  function pintaProximas(falha) {
    if (falha) {
      caixa.innerHTML = '<h2 class="so-leitor">Próximas consultas</h2><div class="ma-vazia" style="margin-top:18px"><strong>As consultas não carregaram</strong><p>' + esc(falha) +
        '</p><button class="abrir" type="button" data-de-novo>Tentar de novo</button><a class="claro" href="' + ZAP + '"' + FORA + ">Chamar no WhatsApp</a></div>";
      S.proximas = [];
      return;
    }
    var l = S.proximas.filter(function (a) { return a.ativa; });
    caixa.innerHTML = '<h2 style="margin:20px 0 12px">' + (l.length > 1 ? "Próximas consultas" : "Próxima consulta") + "</h2>" + (l.length ? l.map(cartao).join("")
      : '<div class="ma-vazia"><strong>Nenhuma consulta marcada</strong><p>Marque agora, a qualquer hora, pelo site.</p><button class="abrir" type="button" data-agenda>Agendar consulta</button></div>');
    $("[data-zap-t]").textContent = l.length ? "Exame ou cirurgia?" : "Prefere falar com alguém?";
    $("[data-zap-s]").textContent = l.length ? "Altere pelo WhatsApp" : "Marque pelo WhatsApp";
    pintaGente();
  }
  // sem consulta marcada e sem histórico: no lugar do vazio, quem atende na clínica. Tocar já abre a agenda com o médico
  var naAgenda = null;
  function pintaGente() {
    var nada = S.proximas && !S.proximas.length && Array.isArray(S.historico) && !S.historico.length, usados = [];
    $(".ma-antes").hidden = Array.isArray(S.historico) && !S.historico.length && !(S.proximas || []).some(function (a) { return !a.ativa; });
    gente.hidden = !nada;
    if (!nada) return;
    gente.innerHTML = '<div class="linha-titulo"><h2>Quem atende aqui</h2><a class="ver" href="/#medicos">Ver todos</a></div><ul class="gente">' + DADOS.destaques.map(function (n) {
      var m = DADOS.medicos.filter(function (d) { var id = chave(d.nome); return d.esp.indexOf(n) >= 0 && fotos[id] && usados.indexOf(id) < 0 && (!naAgenda || naAgenda[id]); })[0];
      if (!m) return "";
      usados.push(chave(m.nome));
      return '<li><button type="button" class="rosto" data-agenda data-agenda-medico="' + chave(m.nome) + '" data-especialidade="' + esc(n) + '">' + cara({ medico: m.nome }, "rosto-foto") +
        "<strong>" + esc(m.nome.replace(/ (Filho|Neto|J[uú]nior|Sobrinho)$/i, "").replace(/^((?:Dra?\. )?\S+) (?:.* )?(\S+)$/, "$1|$2")).replace("|", "<br>") + "</strong><small>" + esc(n.split(" e ")[0]) + "</small></button></li>";
    }).join("") + "</ul>";
    if (naAgenda === null) { // quem saiu da clínica não aparece
      naAgenda = false;
      fetch(API + "medicos", { headers: { Accept: "application/json" } }).then(function (r) { return r.json(); }).then(function (j) {
        var v = {};
        j.especialidades.forEach(function (e) { e.medicos.forEach(function (m) { v[chave(m.nome)] = true; }); });
        naAgenda = v;
        pintaGente();
      }).catch(function () {});
    }
  }
  function pintaHistorico() {
    pintaGente();
    if (!S.historico) {
      passadas.innerHTML = '<ul class="grupo passadas" aria-hidden="true">' + new Array(4).join('<li><div class="item"><i class="item-foto osso"></i><span class="item-t"><i class="osso"></i><i class="osso"></i></span></div></li>') + '</ul><p class="so-leitor" role="status">Carregando o histórico.</p>';
      return;
    }
    if (S.historico === "falhou") { passadas.innerHTML = '<p class="grupo nada">O histórico não carregou agora.</p>'; return; }
    var l = S.historico.concat((S.proximas || []).filter(function (a) { return !a.ativa; }));
    l.sort(function (a, b) { return (b.data + b.hora).localeCompare(a.data + a.hora); });
    var fim = S.tudo ? l.length : POUCAS + (l.length === POUCAS + 1 ? 1 : 0);
    passadas.innerHTML = !l.length ? "" : '<div class="grupo passadas"><ul>' + l.slice(0, fim).map(function (a) {
      var d = dia(a.data);
      return '<li><div class="item">' + cara(a, "item-foto") + '<span class="item-t">' + esc(oQue(a)) + "<small>" + esc(nomeDe(a)) + "</small><small><b>" +
        d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear() + "</b> · " + esc(a.status) + "</small></span></div></li>";
    }).join("") + "</ul>" + (l.length > fim ? '<button class="ma-mais" type="button" data-todas>Ver todas as ' + l.length + "</button>" : "") + "</div>";
  }
  function avisa(t, teste) {
    aviso.innerHTML = t ? '<p class="ma-aviso' + (teste ? " ma-aviso-teste" : "") + '">' + ico("certo") + "<span>" + t + "</span></p>" : "";
  }

  /* ------------------------------------------------------------ folha: remarcar e cancelar. O voltar do celular fecha */

  var folha = $("#folha"), corpo = $(".folha-corpo"), miolo = $("[data-miolo]"), origem = null;
  var R = null; // o que está sendo remarcado: { a, vagas, dia, hora }
  function aberta() { return !folha.hidden && folha.classList.contains("aberta"); }
  function abre(html) {
    miolo.innerHTML = html;
    if (aberta()) return;
    origem = document.activeElement;
    history.pushState({ folha: true }, "");
    folha.hidden = false;
    miolo.scrollTop = 0; // só vale com a folha já à mostra
    raiz.classList.add("trava");
    void corpo.offsetWidth; // desenha a folha embaixo antes de subir
    folha.classList.add("aberta");
    $(".folha-x").focus({ preventScroll: true });
  }
  function fecha(semHistorico) {
    if (!aberta()) return;
    folha.classList.remove("aberta");
    corpo.style.transform = "";
    raiz.classList.remove("trava");
    R = null;
    setTimeout(function () { if (!folha.classList.contains("aberta")) folha.hidden = true; }, 400);
    if (origem && document.contains(origem)) origem.focus({ preventScroll: true });
    if (!semHistorico && history.state && history.state.folha) history.back();
  }
  window.addEventListener("popstate", function (e) { if (!(e.state && e.state.folha)) fecha(true); });
  if (history.state && history.state.folha) history.replaceState(null, ""); // recarregou com a folha aberta

  function folhaCancelar(a) {
    R = { a: a };
    abre('<h2 id="folha-t">Cancelar a consulta?</h2><p><strong>' + esc(nomeDe(a)) + "</strong><br>" + quando(a.data, a.hora).replace(/>(.)/, function (t, c) { return ">" + c.toUpperCase(); }) + '</p><p style="margin-top:8px">O horário fica livre para outro paciente.</p>' +
      '<p class="ma-erro" role="alert" hidden></p><div class="folha-pe"><button class="claro" type="button" data-confirma="cancelar">Sim, cancelar</button><button class="abrir noite" type="button" data-fechar>Manter a consulta</button></div>');
  }
  var TOPO_REMARCAR = '<h2 id="folha-t">Remarcar</h2>';
  function folhaRemarcar(a) {
    var esta = R = { a: a, vagas: null, dia: "", hora: "" };
    abre(TOPO_REMARCAR + '<p class="ma-procura" role="status">Procurando horários livres com o mesmo médico, na mesma unidade…</p>');
    fetch(API + "horarios?profissional_id=" + a.medico_id + "&unidade_id=" + a.unidade_id + (a.especialidade_id ? "&especialidade_id=" + a.especialidade_id : ""), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (R !== esta) return;
        if (j.erro) throw new Error(j.erro);
        R.vagas = {};
        (j.horarios || []).forEach(function (h) {
          var d = R.vagas[h.data] = R.vagas[h.data] || [];
          if (d.indexOf(h.horario) < 0) d.push(h.horario);
        });
        pintaVagas();
      }).catch(function () {
        if (R === esta) miolo.innerHTML = TOPO_REMARCAR + '<p>Os horários não carregaram agora.</p><div class="cta"><a href="' + ZAP + '"' + FORA + ">" + ico("zap") + "Chamar no WhatsApp</a></div>";
      });
  }
  function pintaVagas() {
    var dias = Object.keys(R.vagas).sort(), rolou = $(".dias", miolo) ? $(".dias", miolo).scrollLeft : 0, foco = document.activeElement && document.activeElement.getAttribute("data-vale");
    if (!dias.length) {
      miolo.innerHTML = TOPO_REMARCAR + '<p>Sem horários livres nos próximos 30 dias. Chame no WhatsApp que a recepção procura um encaixe.</p><div class="cta"><a href="' + ZAP + '"' + FORA + ">" + ico("zap") + "Chamar no WhatsApp</a></div>";
      return;
    }
    if (!R.dia) R.dia = dias[0];
    miolo.innerHTML = TOPO_REMARCAR + "<p><strong>" + esc(nomeDe(R.a)) + "</strong><br>Marcada: " + dataLonga(R.a.data).replace("-feira", "") + ", " + hora(R.a.hora) + '</p><div class="dias" role="group" aria-label="Dias com horário livre">' +
      dias.map(function (d) {
        var x = dia(d);
        return '<button class="dia" type="button" data-dia="' + esc(d) + '" data-vale="' + esc(d) + '" aria-pressed="' + (d === R.dia) + '" aria-label="' + dataLonga(d) + '"><small>' + SEMANA[x.getDay()] + "</small><strong>" + x.getDate() + "</strong><small>" + MESES[x.getMonth()] + "</small></button>";
      }).join("") + "</div><h3>" + dataLonga(R.dia).replace(/^./, function (c) { return c.toUpperCase(); }) + '</h3><div class="horas" role="group" aria-label="Horários livres">' +
      R.vagas[R.dia].map(function (h) { return '<button class="hora" type="button" data-hora="' + esc(h) + '" data-vale="' + esc(h) + '" aria-pressed="' + (h === R.hora) + '">' + hora(h) + "</button>"; }).join("") +
      '</div><p class="ma-erro" role="alert" hidden></p><div class="folha-pe"><button class="abrir" type="button" data-confirma="remarcar"' + (R.hora ? "" : " disabled") + ">" +
      (R.hora ? "Remarcar para " + dia(R.dia).getDate() + " " + MESES[dia(R.dia).getMonth()] + ", " + hora(R.hora) : "Escolha um horário") + "</button></div>";
    $(".dias", miolo).scrollLeft = rolou;
    if (foco) { var b = $('[data-vale="' + foco + '"]', miolo); if (b) b.focus({ preventScroll: true }); }
  }
  function confirma(tipo, b) {
    var r = R, a = R.a, novo = { data: R.dia, hora: R.hora }, texto = b.textContent, e = $(".ma-erro", miolo), fica = $(".folha-pe [data-fechar]", miolo);
    r.enviando = b.disabled = true;
    if (fica) fica.disabled = true;
    b.textContent = tipo === "cancelar" ? "Cancelando…" : "Remarcando…";
    e.hidden = true;
    pedir("POST", "meus/" + tipo, tipo === "cancelar" ? { agendamento_id: a.id } : { agendamento_id: a.id, data: novo.data, horario: novo.hora }).then(function (j) {
      var para = tipo === "remarcar" ? quando(novo.data, novo.hora) : "";
      if (j.simulado) avisa("Modo de teste: nada foi alterado na agenda. No site no ar, a consulta seria " + (para ? "remarcada para " + para : "cancelada") + ".", true);
      else {
        avisa(para ? "Pronto, sua consulta foi remarcada para " + para + "." : "Consulta cancelada. O horário já foi liberado na agenda da clínica.");
        // já mostra o resultado e confere com a agenda por trás. A lista pode ter sido relida com a folha aberta
        a = S.proximas.filter(function (x) { return x.id === a.id; })[0] || a;
        if (para) { a.data = novo.data; a.hora = novo.hora; a.espera = true; } else { a.ativa = a.pode_cancelar = a.pode_remarcar = false; a.status_id = 11; a.status = "Desmarcada"; }
        S.proximas.sort(function (x, y) { return (x.data + x.hora).localeCompare(y.data + y.hora); });
        pintaProximas();
        pintaHistorico();
        carregar(true);
      }
      if (R === r) fecha();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }).catch(function (x) {
      if (x.message === "sessao") return;
      var msg = comZap(x.semResposta ? "A conexão caiu. Confira na lista se a mudança já foi feita antes de tentar de novo." : x.message);
      r.enviando = false;
      if (!/ocupado/.test(x.message)) carregar(true); // pode ter sido gravada mesmo sem a resposta: a lista mostra
      if (R !== r) { // a pessoa já tinha fechado a folha
        aviso.innerHTML = '<p class="ma-erro">' + msg + "</p>";
        if (!aberta()) window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      b.disabled = false;
      b.textContent = texto;
      if (fica) fica.disabled = false;
      e.hidden = false;
      e.innerHTML = msg;
      e.scrollIntoView({ block: "nearest" });
    });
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
      corpo.style.transition = corpo.style.transform = "";
      if (ev === "pointerup" && d > 90) fecha();
    });
  });

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-acao],[data-fechar],[data-dia],[data-hora],[data-confirma],[data-todas],[data-de-novo]");
    if (!t || !t.isConnected || t.closest(".ag")) return; // a janela de agendar cuida dos botões dela, e o dia tocado lá já saiu da página
    if (R && R.enviando && !t.hasAttribute("data-fechar")) return;
    if (t.hasAttribute("data-fechar")) return fecha();
    if (t.hasAttribute("data-todas")) { S.tudo = true; return pintaHistorico(); }
    if (t.hasAttribute("data-de-novo")) return carregar();
    if (t.dataset.dia) { R.dia = t.dataset.dia; R.hora = ""; return pintaVagas(); }
    if (t.dataset.hora) { R.hora = t.dataset.hora; return pintaVagas(); }
    if (t.dataset.confirma) return confirma(t.dataset.confirma, t);
    var id = t.closest("[data-id]").dataset.id, a = S.proximas.filter(function (x) { return String(x.id) === id; })[0];
    if (a) (t.dataset.acao === "cancelar" ? folhaCancelar : folhaRemarcar)(a);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fecha(); });
  window.addEventListener("cd-marcou", function () { // marcou uma nova pela janela de agendar
    if (!S.sessao || !S.proximas) return;
    var vazia = $(".ma-vazia", caixa);
    if (vazia) vazia.innerHTML = "<strong>Consulta marcada</strong><p data-atualiza>Atualizando na agenda da clínica…</p>";
    carregar(true);
  });
  history.scrollRestoration = "manual"; // o Android devolvia a rolagem antiga e escondia o aviso do topo
  // saiu numa página e voltou para outra que o navegador tinha guardado: ela não mostra mais a lista
  window.addEventListener("pageshow", function (e) { if (e.persisted && S.sessao && (ler() || {}).token !== S.sessao.token) location.reload(); });

  if (S.sessao) carregar(); else tela("entrar");
})();
