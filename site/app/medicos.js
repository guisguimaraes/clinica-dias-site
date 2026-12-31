/* Clínica Dias no computador e no tablet: a lista de médicos com os horários do lado e a página de cada médico.
   No celular nada disto roda: lá continuam a tela Buscar, a folha da especialidade e a tela cheia do médico (app.js).

   1. Entra depois do app.js, que empresta o que é comum às telas em window.cdApp.
   2. Quem atende, onde e a idade vêm de /api/medicos, a mesma lista da janela de agendar. Os horários vêm de /api/vagas,
      todos de uma vez. Se a agenda do servidor ainda não tiver essa rota, vêm de /api/horarios, um médico por vez, só
      dos que estão na tela.
   3. Tocar num horário abre a janela de agendar já no pagamento (cdAgendar, no agenda.js).
   4. Especialidade e médico ficam só no histórico, nunca no endereço, e tudo aqui está dentro de data-clarity-mask.
      O Clarity esconde texto e data-*, mas lê aria-label, href e id: nada de médico, especialidade, dia ou horário neles.
   5. CRM e RQE: quando a clínica mandar, entram em "registros" no dados.js ({ "nome-do-medico": "CRM-MG 00000" }) e
      aparecem sozinhos embaixo do nome. */
(function () {
  "use strict";

  var A = window.cdApp;
  if (!A) return;
  var $ = A.$, $$ = A.$$, esc = A.esc, ico = A.ico, link = A.link, D = A.D, PC = A.PC, LARGO = A.LARGO, raiz = document.documentElement;
  var SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  var SEMANA_LONGA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var DIAS = 4, POR_VEZ = 10; // colunas de dia em cada cartão; cartões por vez
  var CIDADES = [
    { nome: "Timóteo", ids: ["0", "7"], ponto: [-42.62974, -19.54274] },
    { nome: "Ipatinga", ids: ["8"], ponto: [-42.54862, -19.47516] },
  ];

  /* ------------------------------------------------------------ quem atende, onde e em que agenda */

  var agendas = {};   // id do médico -> [{ pid, uid, eid, esp, min, max }], uma por especialidade e unidade
  var vagas = {};     // "pid-uid-eid" -> { "2027-01-05": ["09:00", ...] }, "espera" ou "erro"
  var estado = "espera"; // a lista de médicos: "espera", "ok" ou "fora" (agenda fora do ar)

  function leAgenda(j) {
    var juntar = window.cdJuntar || {}, novas = {};
    j.especialidades.forEach(function (e) {
      var esp = A.nomeNoSite(e.nome), juntada = juntar[e.id] !== undefined;
      e.medicos.forEach(function (m) {
        var id = A.chave(m.nome), todas = novas[id] = novas[id] || [];
        m.unidades.forEach(function (u) {
          if (String(u) === "1") return; // Coronel Fabriciano, que fechou
          var o = { pid: m.id, uid: u, eid: e.id, esp: esp, min: m.idade_minima, max: m.idade_maxima, juntada: juntada };
          var igual = todas.filter(function (x) { return x.esp === esp && x.uid === u; })[0];
          if (!igual) todas.push(o);
          else {
            var min = Math.min(igual.min || 0, o.min || 0), max = Math.max(igual.max || 0, o.max || 0);
            if (igual.juntada && !juntada) { igual.eid = o.eid; igual.juntada = false; } // vale a agenda principal, como na janela de agendar
            igual.min = min; igual.max = max;
          }
        });
      });
    });
    agendas = novas;
  }
  function chaveDe(o) { return o.pid + "-" + o.uid + "-" + o.eid; }
  function lugar(uid) { return (window.cdUnidades || {})[uid] || { nome: "", endereco: "" }; }
  function cidadeDe(uid) { return CIDADES.filter(function (c) { return c.ids.indexOf(String(uid)) >= 0; })[0] || CIDADES[0]; }
  function idade(o) {
    var min = o.min || 0, max = o.max || 0, fim = max && max < 90;
    if (!min && !max) return "";
    if (!fim) return min > 1 ? "Atende a partir de " + min + " anos" : min ? "Atende a partir de 1 ano" : "Atende todas as idades";
    return min > 1 ? "Atende de " + min + " a " + max + " anos" : "Atende até " + max + " anos";
  }

  /* ------------------------------------------------------------ horários */

  var pediu = false, fila = [], buscando = 0;
  function comeca() { // primeira vez que a lista ou a página de um médico aparece
    if (pediu || estado !== "ok" || !PC.matches) return; // o celular não mostra horário na lista
    pediu = true;
    fetch(A.api + "vagas", { headers: { Accept: "application/json" } }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (j) {
      Object.keys(agendas).forEach(function (id) {
        agendas[id].forEach(function (o) { vagas[chaveDe(o)] = j.vagas[chaveDe(o)] || {}; });
      });
      desenha();
      redesenhaFicha();
    }).catch(function () { A.umPorVez = true; desenha(); redesenhaFicha(); });
  }
  function pede(o, ja) { // só quando /api/vagas não existe; "ja" passa na frente do que a lista pediu
    var k = chaveDe(o), i = fila.indexOf(o);
    if (!A.umPorVez) return;
    if (vagas[k]) { if (ja && i > 0) fila.unshift(fila.splice(i, 1)[0]); return; }
    vagas[k] = "espera";
    fila[ja ? "unshift" : "push"](o);
    anda();
  }
  function larga() { // a lista mudou: quem saiu da tela sai da fila, para os da especialidade escolhida virem logo
    fila = fila.filter(function (o) {
      if (A.atual() === "medico" && (ficha.os || []).indexOf(o) >= 0) return true;
      delete vagas[chaveDe(o)];
      return false;
    });
  }
  function anda() {
    if (buscando >= 2 || !fila.length) return;
    var o = fila.shift(), k = chaveDe(o);
    buscando++;
    fetch(A.api + "horarios?profissional_id=" + o.pid + "&unidade_id=" + o.uid + "&especialidade_id=" + o.eid, { headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        vagas[k] = j.horarios.reduce(function (v, h) { (v[h.data] = v[h.data] || []).push(h.horario.slice(0, 5)); return v; }, {});
      }).catch(function () { vagas[k] = "erro"; }).then(function () {
        buscando--;
        $$('[data-vg="' + k + '"]').forEach(function (el) { atualizaVg(el); });
        poeProximo();
        anda();
      });
  }

  function data(iso) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function daqui(n) { var d = new Date(); d.setDate(d.getDate() + n); return iso(d); }
  function diasDe(o) { // os dias com vaga, já com o filtro de data
    var v = vagas[chaveDe(o)], ate = filtro.dias ? daqui(filtro.dias) : "9999";
    return v && typeof v === "object" ? Object.keys(v).filter(function (d) { return v[d].length && d <= ate; }).sort() : [];
  }
  function primeira(o) { var d = diasDe(o)[0]; return d ? d + " " + vagas[chaveDe(o)][d][0] : "9999"; }
  function sabe(o) { return typeof vagas[chaveDe(o)] === "object"; }
  function porExtenso(d) { var x = data(d); return d === daqui(1) ? "amanhã" : SEMANA_LONGA[x.getDay()].toLowerCase() + ", " + x.getDate() + " de " + MESES_LONGOS[x.getMonth()]; }

  /* os dias e horários de uma agenda: quatro dias por vez, só os que têm vaga. Com um, dois ou três dias, as colunas
     ficam mais largas e fecham o cartão do mesmo jeito */
  function vg(o, linhas) {
    return '<div class="vg" data-vg="' + chaveDe(o) + '" data-linhas="' + linhas + '">' + dentroVg(o, linhas, 0, false) + "</div>";
  }
  function daChave(k) {
    var achou = null;
    Object.keys(agendas).some(function (id) { return agendas[id].some(function (o) { if (chaveDe(o) === k) { achou = o; achou.id = id; } return achou; }); });
    return achou;
  }
  function esqueleto(linhas) {
    var col = "<div><i></i>" + Array(linhas + 1).join("<b></b>") + "</div>";
    return '<div class="vg-espera" role="status"><span class="so-leitor">Buscando os horários</span>' + col + col + col + col + "</div>";
  }
  function recado(t) {
    return '<a class="vg-recado"' + link(A.ZAP) + ">" + ico("zap") + "<span>" + t + "<strong>Chame no WhatsApp</strong></span></a>";
  }
  function dentroVg(o, linhas, de, tudo) {
    var v = vagas[chaveDe(o)], topo = '<div class="vg-topo"><h4>Horários</h4>';
    if (v === undefined && !A.umPorVez && estado === "ok") return topo + "</div>" + esqueleto(linhas);
    if (v === "espera" || (v === undefined && A.umPorVez)) return topo + "</div>" + esqueleto(linhas);
    var dias = diasDe(o);
    if (v === "erro" || !dias.length) {
      return topo + "</div>" + '<div class="vg-nada"><p>' + (v === "erro" ? "Não deu para buscar os horários agora." : "Sem horário aberto nos próximos 30 dias.") + "</p>" +
        recado(v === "erro" ? "A recepção vê para você." : "Dá para pedir um encaixe.") + "</div>";
    }
    var vista = dias.slice(de, de + DIAS), n = vista.length, c = n === 1 ? 4 : n === 2 ? 2 : 1;
    var fileiras = vista.map(function (d) { return Math.ceil(v[d].length / c); }), maior = Math.max.apply(null, fileiras);
    var mostra = tudo ? maior : Math.min(linhas, maior), poucos = maior < linhas - 1;
    return topo + (dias.length > DIAS
      ? '<span class="vg-setas"><button type="button" class="bola" data-vg-passo="-1" aria-label="Dias anteriores"' + (de ? "" : " disabled") + ">" + ico("dir") + "</button>" +
        '<button type="button" class="bola" data-vg-passo="1" aria-label="Próximos dias"' + (de + DIAS < dias.length ? "" : " disabled") + ">" + ico("dir") + "</button></span>" : "") + "</div>" +
      '<div class="vg-dias' + (tudo ? " vg-tudo" : "") + '" style="--n:' + n + ";--c:" + c + '">' + vista.map(function (d) {
        var x = data(d), hs = v[d].slice(0, tudo ? undefined : mostra * c), falta = poucos ? Math.ceil(hs.length / c) * c - hs.length : mostra * c - hs.length;
        return '<section class="vg-dia"><h5><b>' + (d === daqui(1) ? "Amanhã" : n < 3 ? SEMANA_LONGA[x.getDay()] : SEMANA[x.getDay()]) + "</b>" + x.getDate() + " " + (n < 3 ? "de " + MESES_LONGOS[x.getMonth()] : MESES[x.getMonth()]) + "</h5><ul>" +
          hs.map(function (h) { return '<li><button type="button" class="vg-h" data-vaga="' + d + " " + h + '">' + h + '<span class="so-leitor">, ' + porExtenso(d) + "</span></button></li>"; }).join("") +
          Array(Math.max(0, falta) + 1).join('<li class="vg-n" aria-hidden="true">–</li>') + "</ul></section>";
      }).join("") + "</div>" +
      (poucos ? recado("Precisa de outro dia ou horário?") : "") +
      (maior > linhas ? '<button type="button" class="vg-mais" data-vg-tudo>' + (tudo ? "Mostrar menos" : "Mostrar mais horários") + ico("baixo") + "</button>" : "");
  }
  function atualizaVg(el, de, tudo) {
    var o = daChave(el.dataset.vg);
    if (!o) return;
    el.dataset.de = de || 0;
    el.dataset.tudo = tudo ? "1" : "";
    el.innerHTML = dentroVg(o, +el.dataset.linhas, de || 0, tudo);
  }

  /* ------------------------------------------------------------ a lista */

  var filtro = { esp: "", cidade: "", dias: 0, crianca: false }, quantos = POR_VEZ, todasEsp = false;
  var lm = $("[data-lm]");

  // as agendas de um médico que passam no filtro, da vaga mais próxima para a mais distante
  function servem(id) {
    return (agendas[id] || []).filter(function (o) {
      if (filtro.esp && o.esp !== filtro.esp) return false;
      if (filtro.cidade && cidadeDe(o.uid).nome !== filtro.cidade) return false;
      if (filtro.crianca && (o.min || 0) >= 12) return false;
      return !(filtro.dias && sabe(o) && !diasDe(o).length);
    }).sort(function (a, b) { return primeira(a) < primeira(b) ? -1 : primeira(a) > primeira(b) ? 1 : 0; });
  }
  function achados() {
    return D.medicos.filter(function (d) {
      if (estado !== "ok") return !filtro.esp || d.esp.indexOf(filtro.esp) >= 0;
      return servem(d.id).length;
    }).map(function (d) { return { d: d, os: servem(d.id) }; })
      .sort(function (a, b) {
        var x = a.os[0] ? primeira(a.os[0]) : "", y = b.os[0] ? primeira(b.os[0]) : "";
        return x < y ? -1 : x > y ? 1 : b.d.foto - a.d.foto;
      });
  }

  function registro(d) { var r = (D.registros || {})[d.id]; return r ? '<span class="med-crm">' + esc(r) + "</span>" : ""; }
  function abasDe(os, o) { // mais de uma especialidade ou unidade: a pessoa troca ali mesmo
    if (os.length < 2) return "";
    var esps = os.map(function (x) { return x.esp; }).filter(function (x, i, v) { return v.indexOf(x) === i; });
    return '<div class="med-abas" role="group" aria-label="Escolha a agenda">' + os.map(function (x) {
      return '<button type="button" data-agenda-de="' + chaveDe(x) + '" aria-pressed="' + (x === o) + '">' + esc(esps.length > 1 ? A.areaCurta(x.esp) : cidadeDe(x.uid).nome) + "</button>";
    }).join("") + "</div>";
  }
  function cartao(x, qual) {
    var d = x.d, os = x.os, o = os.filter(function (y) { return chaveDe(y) === qual; })[0] || os[0], area = o ? o.esp : filtro.esp || d.esp[0];
    if (o && A.umPorVez) pede(o);
    var u = o ? lugar(o.uid) : null;
    return '<li class="med" data-quem="' + d.id + '"><div class="med-quem"><div class="med-cab">' +
      '<button type="button" class="med-foto" data-medico="' + d.id + '" data-area="' + esc(area) + '" tabindex="-1" aria-hidden="true">' + A.cara(d, "rosto-foto") + "</button>" +
      '<div><h3><button type="button" data-medico="' + d.id + '" data-area="' + esc(area) + '">' + esc(d.nome) + "</button></h3><p>" + esc((filtro.esp ? [filtro.esp].concat(d.esp.filter(function (e) { return e !== filtro.esp; })) : d.esp).map(A.areaCurta).join(", ")) + registro(d) + "</p></div></div>" +
      abasDe(os, o) + '<ul class="med-info">' +
      (o && idade(o) ? "<li>" + ico("pessoa") + "<span>" + idade(o) + "</span></li>" : "") +
      (u ? "<li>" + ico("pino") + "<span>" + esc(u.nome) + "<small>" + esc(u.endereco) + '<button type="button" class="med-mapa" data-no-mapa="' + cidadeDe(o.uid).nome + '">Mapa</button></small></span></li>'
        : "<li>" + ico("pino") + "<span>" + esc(d.cidades.join(" e ")) + "</span></li>") +
      '</ul><button type="button" class="med-ver" data-medico="' + d.id + '" data-area="' + esc(area) + '">Ver perfil' + ico("dir") + '</button></div><div class="med-agenda">' + (o ? vg(o, 4)
        : '<div class="vg"><div class="vg-topo"><h4>Horários</h4></div><div class="vg-nada"><p>Os horários abrem na agenda on-line.</p><a class="abrir" href="' + A.ZAP + '" data-agenda data-agenda-medico="' + d.id + '">Ver horários</a></div></div>') + "</div></li>";
  }

  function plural(n, um, muitos) { return n + " " + (n === 1 ? um : muitos); }
  function pilulas(lista) {
    return "<ul>" + lista.map(function (n) { return '<li><button type="button" data-esp="' + esc(n) + '">' + esc(A.areaCurta(n)) + "</button></li>"; }).join("") + "</ul>";
  }
  function faixa() { // no lugar do "Escolha a cidade": a especialidade é o que a pessoa procura primeiro
    var resto = D.especialidades.map(function (e) { return e.nome; }).filter(function (n) { return D.destaques.indexOf(n) < 0; });
    return '<section class="faixa"><h2>Qual especialidade você procura?</h2>' + pilulas(todasEsp ? D.destaques.concat(resto) : D.destaques.slice(0, 6)).replace("</ul>",
      '<li><button type="button" class="faixa-mais" data-todas-esp>' + (todasEsp ? "Ver menos" : "Ver todas") + "</button></li></ul>") + "</section>";
  }
  function semNinguem(e) { // especialidade que não está na agenda on-line
    return '<li class="med med-zap"><span class="bola zap">' + ico("zap") + "</span><div><h3>" + esc(e.nome) + " é marcada pelo WhatsApp</h3><p>A recepção vê o melhor dia para você.</p></div>" +
      '<a class="abrir abrir-zap"' + link(A.ZAP_AGENDAR) + ">Chamar no WhatsApp</a></li>";
  }
  function desenha() {
    if (!PC.matches || !lm) return;
    larga();
    var e = filtro.esp && A.especialidade(filtro.esp), v = achados(), corta = v.slice(0, quantos), filtrado = filtro.cidade || filtro.dias || filtro.crianca;
    $("[data-lm-titulo]").textContent = e ? e.nome : "Médicos e horários";
    $("[data-lm-texto]").textContent = e ? e.texto : "";
    $("[data-lm-faixa]").innerHTML = e ? "" : faixa();
    $("[data-chip-esp]").innerHTML = e ? '<button type="button" class="chip chip-x" data-tira-esp>' + esc(A.areaCurta(e.nome)) + ico("x") + '<span class="so-leitor">: tirar esse filtro</span></button>' : "";
    $("[data-lm-conta]").innerHTML = v.length ? plural(v.length, "profissional", "profissionais") : "";
    lm.innerHTML = corta.length ? corta.map(function (x) { return cartao(x); }).join("")
      : e && !filtrado && !A.medicosDe(e.nome).length ? semNinguem(e)
      : '<li class="med med-zap"><span class="bola zap">' + ico("zap") + "</span><div><h3>Ninguém com esses filtros</h3><p>Tire um dos filtros ou fale com a recepção.</p></div>" +
        '<button type="button" class="abrir abrir-claro" data-limpa-filtros>Limpar filtros</button></li>';
    $("[data-lm-mais]").hidden = v.length <= quantos;
    $("[data-quando]").value = String(filtro.dias);
    $("[data-onde]").value = filtro.cidade;
    $("[data-crianca]").setAttribute("aria-pressed", String(filtro.crianca));
    $$(".chip-quando").forEach(function (c) { c.classList.toggle("ligado", !!filtro.dias); });
  }

  /* ------------------------------------------------------------ busca: a mesma do celular, com a lista embaixo do campo */

  var procura = $("[data-procura]"), lugarForm = $("[data-lugar-form]"), sugere = $("[data-sugere]"), buscar = $("#tela-buscar");
  var form = $("[data-form]"), resultado = $("[data-resultado]"), ajuda = $("[data-ajuda]"), q = $("#q");
  function monta() { // no computador, o campo do celular entra na barra de busca; na volta para o celular, volta para o lugar dele
    if (PC.matches) {
      lugarForm.appendChild(form);
      sugere.appendChild(resultado);
      sugere.appendChild(ajuda);
      q.placeholder = "Especialidade, médico ou sintoma";
    } else {
      buscar.appendChild(form);
      buscar.appendChild($(".abas", buscar));
      buscar.appendChild(resultado);
      buscar.appendChild(ajuda);
      q.placeholder = "Médico, exame ou sintoma";
    }
  }
  function abreSugestao(sim) { sugere.hidden = !sim; procura.classList.toggle("aberta", sim); }
  function poeProcura(tela) { // a barra de busca é uma só: no início fica embaixo dos slides
    var alvo = $(tela === "inicio" ? "[data-procura-inicio]" : "[data-procura-lista]");
    if (procura.parentNode !== alvo) { abreSugestao(false); alvo.appendChild(procura); }
  }
  q.addEventListener("focus", function () { if (PC.matches) abreSugestao(true); });
  q.addEventListener("input", function () { if (PC.matches) abreSugestao(true); });
  form.addEventListener("submit", function () {
    if (!PC.matches) return;
    var primeiro = q.value.trim().length > 1 && $(".item", resultado);
    if (primeiro) return primeiro.click();
    if (q.value.trim().length > 1) return abreSugestao(true);
    abreSugestao(false);
    if (A.atual() !== "buscar") A.ir("buscar");
    desenha();
  });
  $("[data-vai]").addEventListener("click", function () { form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit", { cancelable: true })); });
  procura.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !sugere.hidden) { e.stopPropagation(); abreSugestao(false); return q.blur(); }
    if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || sugere.hidden || e.target.matches("select")) return;
    var itens = $$(".item", sugere), i = itens.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1);
    e.preventDefault();
    if (i < 0) q.focus(); else if (itens[i]) itens[i].focus();
  });
  document.addEventListener("pointerdown", function (e) { if (!sugere.hidden && !procura.contains(e.target)) abreSugestao(false); });
  document.addEventListener("focusin", function (e) { if (!sugere.hidden && !procura.contains(e.target)) abreSugestao(false); });
  // escolheu alguma coisa na lista: ela fecha e o campo limpa
  sugere.addEventListener("click", function (e) { if (e.target.closest(".item")) setTimeout(limpaBusca, 0); });
  function limpaBusca() { abreSugestao(false); if (q.value) { q.value = ""; q.dispatchEvent(new Event("input")); abreSugestao(false); } }

  /* ------------------------------------------------------------ escolhas */

  function rolaPara(el) {
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start", behavior: A.QUIETO.matches ? "auto" : "smooth" });
  }
  function muda(o) { Object.keys(o).forEach(function (k) { filtro[k] = o[k]; }); quantos = POR_VEZ; desenha(); }
  function escolhe(nome) { // de qualquer tela: abre a lista já na especialidade
    if (A.atual() === "buscar") history.pushState({ tela: "buscar", esp: nome }, "");
    else { A.ir("buscar"); history.replaceState({ tela: "buscar", esp: nome }, ""); }
    muda({ esp: nome });
    window.scrollTo(0, 0);
  }
  $("[data-onde]").addEventListener("change", function () { muda({ cidade: this.value }); if (this.value) acende(this.value); });
  $("[data-quando]").addEventListener("change", function () { muda({ dias: +this.value }); });
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-vaga],[data-vg-passo],[data-vg-tudo],[data-agenda-de],[data-todas-esp],[data-tira-esp],[data-crianca],[data-limpa-filtros],[data-lm-mais],[data-no-mapa],[data-mapa-g],[data-volta-ficha]");
    if (!t || !PC.matches) return;
    var caixa = t.closest(".vg");
    if (t.dataset.vaga) return marca(t, caixa);
    if (t.dataset.vgPasso) return atualizaVg(caixa, Math.max(0, +caixa.dataset.de + DIAS * t.dataset.vgPasso || (t.dataset.vgPasso > 0 ? DIAS : 0)), !!caixa.dataset.tudo);
    if (t.hasAttribute("data-vg-tudo")) return atualizaVg(caixa, +caixa.dataset.de || 0, !caixa.dataset.tudo);
    if (t.dataset.agendaDe) return trocaAgenda(t);
    if (t.hasAttribute("data-todas-esp")) { todasEsp = !todasEsp; return $("[data-lm-faixa]").innerHTML = faixa(); }
    if (t.hasAttribute("data-tira-esp")) { history.pushState({ tela: "buscar" }, ""); return muda({ esp: "" }); }
    if (t.hasAttribute("data-crianca")) return muda({ crianca: !filtro.crianca });
    if (t.hasAttribute("data-limpa-filtros")) return muda({ cidade: "", dias: 0, crianca: false });
    if (t.hasAttribute("data-lm-mais")) { quantos += POR_VEZ; return desenha(); }
    if (t.dataset.noMapa) { acende(t.dataset.noMapa); return LARGO.matches && A.atual() === "buscar" ? undefined : amplia(true); }
    if (t.hasAttribute("data-mapa-g")) return amplia(!raiz.classList.contains("mapa-g"));
    if (t.hasAttribute("data-volta-ficha")) return veio ? history.back() : A.ir("buscar");
  });
  function trocaAgenda(b) {
    var o = daChave(b.dataset.agendaDe), li = b.closest(".med");
    if (li) {
      var d = A.conhecidos[li.dataset.quem], nova = document.createElement("ul");
      nova.innerHTML = cartao({ d: d, os: servem(d.id) }, chaveDe(o));
      li.replaceWith(nova.firstElementChild);
      return $('[data-agenda-de="' + chaveDe(o) + '"]', lm).focus({ preventScroll: true });
    }
    ficha.o = o;
    desenhaAgendaFicha();
    desenhaValores();
    $('[data-agenda-de="' + chaveDe(o) + '"]', $("[data-ficha]")).focus({ preventScroll: true });
  }
  function marca(b, caixa) {
    var o = daChave(caixa.dataset.vg), p = b.dataset.vaga.split(" "), v = vagas[chaveDe(o)];
    window.cdAgendar(b, {
      especialidade: o.eid, medico: o.pid, unidade: o.uid, data: p[0], horario: p[1],
      horarios: Object.keys(v).sort().reduce(function (l, d) { return l.concat(v[d].map(function (h) { return { data: d, horario: h }; })); }, []),
    });
  }

  /* ------------------------------------------------------------ página do médico */

  var ficha = { id: "", area: "", o: null }, veio = false, precos = {}, planos = {};
  var NOMES_PLANOS = { "consaude": "Consaúde", "correio postal saude": "Postal Saúde, Correios", "icds": "ICDS" };

  function abre(id, area, img, semHistorico) {
    var d = A.conhecidos[id];
    if (!d) return;
    if (!img && A.atual() === "buscar") img = $('[data-quem="' + id + '"] .med-foto img', lm); // clicou no nome: quem cresce é a foto do cartão
    if (!semHistorico) { A.guardaRolagem(); history.pushState({ tela: "medico", medico: id + ":" + (area || "") }, "", A.enderecos.medico); }
    veio = veio || !semHistorico;
    A.transforma(A.naTela(img) ? img : null, function () {
      desenhaFicha(id, area);
      A.poeTela("medico", 0);
      $("[data-volta-ficha]").focus({ preventScroll: true });
    }, function () { return $(".fm-foto"); }, img);
  }
  function desenhaFicha(id, area) {
    var d = A.conhecidos[id], alvo = $("[data-ficha]");
    if (!d || !alvo) return;
    var os = (agendas[id] || []).filter(function (o) { return !area || o.esp === area; });
    if (!os.length) os = agendas[id] || [];
    ficha = { id: id, area: area, os: os.slice().sort(function (a, b) { return primeira(a) < primeira(b) ? -1 : 1; }), o: null };
    ficha.o = ficha.os[0] || null;
    var o = ficha.o, principal = area || (o ? o.esp : d.esp[0]);
    var esps = [principal].concat(d.esp.filter(function (n) { return n !== principal; }));
    var embaixo = D.abertas.indexOf(d.id) >= 0 ? A.fotoGrande(d).replace(".jpg", "-p.jpg") : A.fotoPequena(d);
    var colegas = A.medicosDe(principal).filter(function (x) { return x.id !== d.id; }).slice(0, 7);
    var textos = esps.map(function (n) { return A.especialidade(n); }).filter(function (e) { return e && e.texto; });
    alvo.innerHTML = '<div class="fm-faixa"><button type="button" class="fm-volta" data-volta-ficha>' + ico("dir") + "<span>Voltar para os médicos</span></button>" + '<header class="fm-capa">' +
      (d.foto ? '<div class="fm-foto"><img src="' + embaixo + '" alt=""><img src="' + A.fotoGrande(d) + '" alt=""></div>' : '<div class="fm-foto sem-foto" aria-hidden="true"><img src="/img/simbolo.svg" alt=""></div>') +
      '<div class="fm-txt"><h1 id="fm-t"' + (d.nome.length > 28 ? ' class="longo"' : "") + ">" + esc(d.nome) + '</h1><p class="fm-esp">' + esc(esps.map(A.areaCurta).join(", ")) + registro(d) + "</p>" +
      (textos.length ? '<p class="fm-resumo">' + esc(textos[0].texto) + "</p>" : "") +
      '<div class="fm-acao"><a class="abrir" href="' + A.ZAP_AGENDAR + '" data-agenda data-agenda-medico="' + d.id + '"' + (principal ? ' data-especialidade="' + esc(A.NA_AGENDA[principal] || principal) + '"' : "") + ">Agendar consulta</a>" +
      '<a class="fm-zap"' + link(A.ZAP) + ">" + ico("zap") + "<span>WhatsApp</span></a></div></div>" +
      '<dl class="fm-dados">' + dado("proximo", "Próximo horário", o) + dado("onde", "Atende em", ondeAtende(d)) + dado("idade", "Idade", o) + dado("preco", "Consulta particular", o) + dado("planos", "Convênios", o) + "</dl></header></div>" +
      '<div class="fm"><div class="fm-col">' +
      (textos.length > 1 ? '<section class="fm-parte" id="fm-sobre">' + textos.slice(1).map(function (e) { return "<h2>" + esc(e.nome) + "</h2><p>" + esc(e.texto) + "</p>"; }).join("") + "</section>" : "") +
      '<section class="fm-parte" id="fm-valores"><h2>Valor da consulta</h2><div data-fm-valores></div></section>' +
      '<section class="fm-parte" id="fm-onde"><h2>Onde atende</h2><div data-fm-onde></div></section></div>' +
      '<div class="fm-col"><aside class="fm-agenda" aria-label="Agendar consulta" data-fm-agenda></aside>' +
      '<section class="fm-parte" id="fm-convenios"><h2>Convênios</h2><div data-fm-planos></div></section></div></div>' +
      (colegas.length ? '<section class="fm-outros"><h2>Também atende' + (colegas.length > 1 ? "m" : "") + " na área</h2><ul class=\"gente\">" + colegas.map(function (c) { return A.rosto(c, c.cidades.join(" e "), principal); }).join("") + "</ul></section>" : "");
    desenhaAgendaFicha();
    desenhaValores();
    comeca();
  }
  /* os dados da faixa: cada um aparece quando chega, e some se não tiver */
  function dado(qual, nome, valor) {
    return '<div data-fm-dado="' + qual + '"' + (valor ? "" : " hidden") + "><dt>" + nome + "</dt><dd>" + (typeof valor === "string" ? esc(valor) : "<i></i>") + "</dd></div>";
  }
  function poe(qual, valor) {
    var x = $('[data-fm-dado="' + qual + '"]');
    if (!x) return;
    x.hidden = !valor;
    $("dd", x).textContent = valor;
  }
  function espera(qual) { var x = $('[data-fm-dado="' + qual + '"]'); if (x) { x.hidden = false; $("dd", x).innerHTML = "<i></i>"; } }
  function ondeAtende(d) { // o nome da entrada quando é um lugar só; as cidades quando são duas
    var us = (agendas[d.id] || []).map(function (x) { return lugar(x.uid).nome; }).filter(function (x, i, v) { return x && v.indexOf(x) === i; });
    return us.length === 1 ? us[0] : d.cidades.join(" e ");
  }
  function poeProximo() { // o primeiro horário livre em todas as agendas dele, depois que todas responderam
    if (!ficha.o || ficha.os.some(function (o) { return !sabe(o) && vagas[chaveDe(o)] !== "erro"; })) return;
    var p = ficha.os.filter(sabe).map(primeira).sort()[0] || "9999", d = p.slice(0, 10), x = data(d);
    poe("proximo", p === "9999" ? "" : (d === daqui(1) ? "Amanhã" : SEMANA[x.getDay()] + ", " + x.getDate() + " " + MESES[x.getMonth()]) + " às " + p.slice(11));
  }
  function redesenhaFicha() { if (A.atual() === "medico" && ficha.id) { if (!ficha.o) return desenhaFicha(ficha.id, ficha.area); desenhaAgendaFicha(); } }
  function desenhaAgendaFicha() {
    var alvo = $("[data-fm-agenda]"), o = ficha.o, d = A.conhecidos[ficha.id];
    if (!alvo) return;
    if (o) { ficha.os.forEach(function (x) { pede(x, true); }); pede(o, true); }
    var todas = agendas[ficha.id] || [], qual = o ? [d.esp.length > 1 ? o.esp : "", todas.some(function (x) { return x.uid !== o.uid; }) ? lugar(o.uid).nome : ""].filter(Boolean).join(" em ") : "";
    alvo.innerHTML = "<h2>Agendar consulta</h2>" + (o ? abasDe(ficha.os, o) + (qual ? '<p class="fm-qual">' + esc(qual) + "</p>" : "") + vg(o, 6) + '<p class="fm-nota">Você confere tudo antes de confirmar.</p>'
      : '<div class="vg-nada"><p>Os horários abrem na agenda on-line.</p><a class="abrir" href="' + A.ZAP + '" data-agenda data-agenda-medico="' + d.id + '">Ver horários</a></div>');
    $("[data-fm-onde]").innerHTML = '<ul class="fm-unidades">' + A.UNIDADES.map(function (x, i) {
      var aqui = (agendas[ficha.id] || []).filter(function (y) { return cidadeDe(y.uid).nome === x.nome; })[0];
      if (!aqui && d.cidades.indexOf(x.nome) < 0) return "";
      var l = aqui ? lugar(aqui.uid) : { nome: x.nome, endereco: x.curta + ", " + x.bairro }, porta2 = /Portaria 2$/.test(l.nome); // cada entrada com a foto dela
      return '<li><button type="button" data-unidade="' + i + '"><img src="/img/' + (porta2 ? "fachada-portaria2" : x.foto) + '.webp" alt="" style="object-position:' + (porta2 ? "50% 50%" : x.pos) + '" loading="lazy"><span><strong>' + esc(l.nome) + "</strong><small>" + esc(l.endereco) + "</small></span></button>" +
        '<a class="bola zap"' + link(x.zap) + ' aria-label="Chamar no WhatsApp: ' + x.nome + '">' + ico("zap") + '</a><a class="bola"' + link(porta2 ? x.rota2 : x.rota) + ' aria-label="Traçar rota até ' + esc(l.nome) + '">' + ico("rota") + "</a></li>";
    }).join("") + "</ul>";
    if (o) poe("idade", idade(o).replace("Atende ", "").replace(/^./, function (x) { return x.toUpperCase(); }));
    poeProximo();
  }

  /* valores e convênios: os mesmos que a janela de agendar mostra. Cada médico leva alguns segundos para responder */
  function busca(mapa, k, rota, pronto) {
    if (mapa[k]) return mapa[k] === "espera" ? undefined : pronto();
    mapa[k] = "espera";
    fetch(A.api + rota, { headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { mapa[k] = j; }).catch(function () { mapa[k] = "erro"; }).then(function () { pronto(); if (mapa[k] === "erro") delete mapa[k]; });
  }
  function semCentavos(v) { return esc(v.replace(/,00$/, "").replace(" ", "\u00a0")); }
  function desenhaValores() {
    var o = ficha.o, v = $("[data-fm-valores]"), c = $("[data-fm-planos]");
    if (!v) return;
    if (!o) { v.innerHTML = c.innerHTML = '<p class="fm-aviso">Aparece na hora de agendar.</p>'; return; }
    var kp = chaveDe(o), kc = o.pid + "-" + o.eid;
    espera("preco"); espera("planos");
    v.innerHTML = '<div class="fm-espera fm-espera-valores"><i></i><i></i><i></i><i></i><i></i></div>';
    c.innerHTML = '<div class="fm-espera fm-espera-planos"><i></i><i></i><i></i><i></i></div>';
    busca(precos, kp, "precos?profissional_id=" + o.pid + "&unidade_id=" + o.uid + "&especialidade_id=" + o.eid, function () {
      if (ficha.o !== o) return;
      var p = precos[kp], part = p !== "erro" && p.particular, linhas = [];
      function par(nome, x, sub) {
        var pix = x && x.dinheiro_pix && x.dinheiro_pix.centavos ? semCentavos(x.dinheiro_pix.valor) : "", car = x && x.cartao && x.cartao.centavos ? semCentavos(x.cartao.valor) : "";
        if (pix || car) linhas.push("<tr" + (sub ? "" : ' class="principal"') + '><th scope="row">' + esc(nome) + "</th><td>" + (pix || "–") + "</td><td>" + (car || "–") + "</td></tr>");
      }
      if (part) { par("Particular", part); (p.descontos || []).forEach(function (x) { par(x.nome, x, true); }); }
      $("[data-fm-valores]").innerHTML = linhas.length
        ? '<table class="fm-tabela"><thead><tr><td></td><th scope="col">Dinheiro ou Pix</th><th scope="col">Cartão</th></tr></thead><tbody>' + linhas.join("") + '</tbody></table><p class="fm-aviso">O pagamento é na clínica, no dia da consulta.</p>'
        : '<p class="fm-aviso">O valor dessa consulta a recepção informa pelo <a' + link(A.ZAP) + ">WhatsApp</a>.</p>";
      var pix = part && part.dinheiro_pix, car = part && part.cartao;
      poe("preco", pix && pix.centavos ? pix.valor.replace(/,00$/, "") + " no Pix" : car && car.centavos ? car.valor.replace(/,00$/, "") + " no cartão" : "");
    });
    busca(planos, kc, "convenios?profissional_id=" + o.pid + "&especialidade_id=" + o.eid, function () {
      if (ficha.o !== o) return;
      var l = planos[kc] !== "erro" && planos[kc].convenios || [];
      $("[data-fm-planos]").innerHTML = l.length ? '<ul class="fm-planos' + (l.length > 6 ? " tres" : "") + '">' + l.map(function (x) {
        var n = A.limpa(x.nome).replace(/[^a-z0-9]+/g, " ").trim(), achou = A.CONVENIOS.filter(function (y) {
          var m = A.limpa(y[0]).replace(/[^a-z0-9]+/g, " ").trim();
          return m === n || (n.split(" ")[0] !== "cardfacil" && m.split(" ")[0] === n.split(" ")[0]) || (n === "sul america" && m === "sulamerica");
        })[0];
        var nome = achou ? achou[0] : NOMES_PLANOS[n] || x.nome;
        return "<li>" + (achou && achou[1] ? A.marca(achou, true) + (/empresarial/.test(n) ? "<small>Empresarial</small>" : "") : "<b>" + esc(nome) + "</b>") + '<span class="so-leitor">' + esc(nome) + "</span></li>";
      }).join("") + '</ul><p class="fm-aviso">Leve a carteirinha. A cobertura do seu plano é conferida ao agendar.</p>'
        : '<p class="fm-aviso">Confirme o seu plano com a recepção pelo <a' + link(A.ZAP) + ">WhatsApp</a>.</p>";
      poe("planos", l.length ? plural(l.length, "plano aceito", "planos aceitos") : "");
    });
  }

  /* ------------------------------------------------------------ mapa de verdade (MapLibre, ruas do OpenStreetMap), o mesmo que o site já tinha.
     Só baixa quando a lista aparece em tela larga, ou quando a pessoa pede o mapa */

  var caixaMapa = $("[data-mapa]"), telaMapa = $("[data-mapa-tela]"), mapa = null, carregou = false;
  var PINO = '<svg viewBox="0 0 32 42" aria-hidden="true"><path d="M16 41C16 41 3 26.5 3 16a13 13 0 0 1 26 0c0 10.5-13 25-13 25z"/><circle cx="16" cy="16" r="5.2"/></svg>';
  function enquadra(rapido) {
    if (!mapa) return;
    var b = new mapa.lib.LngLatBounds(), g = raiz.classList.contains("mapa-g");
    CIDADES.forEach(function (c) { b.extend(c.ponto); });
    mapa.fitBounds(b, { padding: g ? { top: 160, bottom: 120, left: 260, right: 260 } : { top: 110, bottom: 110, left: 62, right: 62 }, duration: rapido || A.QUIETO.matches ? 0 : 900 });
  }
  function acende(nome) {
    CIDADES.forEach(function (c) { if (c.el) c.el.classList.toggle("ativo", c.nome === nome); });
  }
  function carregaMapa() {
    if (carregou || !PC.matches) return;
    carregou = true;
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/js/vendor/maplibre/maplibre-gl.css";
    document.head.appendChild(css);
    import("/js/vendor/maplibre/maplibre-gl.mjs").then(function (lib) {
      var m = new lib.Map({
        container: telaMapa, style: "https://tiles.openfreemap.org/styles/liberty", center: [-42.589, -19.509], zoom: 10.6,
        cooperativeGestures: true, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
        locale: {
          "CooperativeGesturesHandler.WindowsHelpText": "Segure Ctrl e role para aproximar o mapa", "CooperativeGesturesHandler.MacHelpText": "Segure ⌘ e role para aproximar o mapa",
          "CooperativeGesturesHandler.MobileHelpText": "Use dois dedos para mexer no mapa", "NavigationControl.ZoomIn": "Aproximar", "NavigationControl.ZoomOut": "Afastar",
        },
      });
      m.lib = lib;
      mapa = m;
      m.on("style.load", function () { cores(m); });
      CIDADES.forEach(function (c, i) {
        var el = document.createElement("button");
        el.type = "button";
        el.className = "pino";
        el.setAttribute("data-unidade", i);
        el.innerHTML = "<strong>" + c.nome + "</strong>" + PINO;
        c.el = el;
        new lib.Marker({ element: el, anchor: "bottom" }).setLngLat(c.ponto).addTo(m);
      });
      enquadra(true);
      m.once("load", function () { caixaMapa.classList.add("pronto"); credito(); });
    }).catch(function () { caixaMapa.classList.add("sem-mapa"); });
  }
  function credito() { // no mapa pequeno, o crédito do OpenStreetMap fica no botão (i); no grande, por extenso
    var c = $(".maplibregl-ctrl-attrib", telaMapa), g = raiz.classList.contains("mapa-g");
    if (c) { c.classList.toggle("maplibregl-compact-show", g); if (g) c.setAttribute("open", ""); else c.removeAttribute("open"); }
  }
  function cores(m) { // as cores do site: fundo claro, água no petróleo claro, textos no azul do logo
    function pinta(camada, prop, valor) { if (m.getLayer(camada)) m.setPaintProperty(camada, prop, valor); }
    pinta("background", "background-color", "#F1F3F4");
    ["water", "waterway_river"].forEach(function (c, i) { pinta(c, i ? "line-color" : "fill-color", "#BBD5DC"); });
    pinta("park", "fill-color", "#DDE8DC");
    pinta("landcover_wood", "fill-color", "#D8E5D8");
    pinta("landcover_grass", "fill-color", "#E2EBDF");
    pinta("landuse_residential", "fill-color", "#ECEFF1");
    m.getStyle().layers.forEach(function (l) { // ruas brancas com contorno claro, no lugar do amarelo
      if (l.type === "line" && /^(road|bridge|tunnel)_/.test(l.id) && !/rail/.test(l.id)) pinta(l.id, "line-color", /casing/.test(l.id) ? "#C9D4DA" : "#FFFFFF");
    });
    ["label_city", "label_town", "label_village", "label_other", "highway-name-major", "highway-name-minor"].forEach(function (c) { pinta(c, "text-color", "#2B4161"); });
  }
  function amplia(sim) {
    carregaMapa();
    raiz.classList.toggle("mapa-g", sim);
    raiz.classList.toggle("trava", sim);
    (sim ? $("[data-mapa-dentro]") : $("[data-mapa-lugar]")).appendChild(caixaMapa);
    $("[data-mapa-janela]").hidden = !sim;
    if (mapa) { mapa.resize(); enquadra(true); credito(); }
    if (sim) $("[data-mapa-g]", caixaMapa).focus({ preventScroll: true });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && raiz.classList.contains("mapa-g")) amplia(false); });
  $("[data-mapa-janela]").addEventListener("click", function (e) { if (e.target === this || e.target.hasAttribute("data-mapa-dentro")) amplia(false); });
  if (matchMedia("(hover: hover)").matches && lm) lm.addEventListener("mouseover", function (e) {
    var li = e.target.closest(".med"), k = li && $("[data-vg]", li), o = k && daChave(k.dataset.vg);
    if (o) acende(cidadeDe(o.uid).nome);
  });

  /* ------------------------------------------------------------ o que o app.js chama */

  function tela(nome) { // trocou de tela
    if (!PC.matches) return;
    if (nome === "inicio" || nome === "buscar") poeProcura(nome);
    if (nome === "buscar") { comeca(); if (LARGO.matches) carregaMapa(); }
  }
  window.cdMedicos = {
    abre: abre, escolhe: escolhe, tela: tela,
    tudo: function () { // o "Médicos" da barra é sempre a lista inteira
      if (filtro.esp) { if (history.state && history.state.esp) history.pushState({ tela: "buscar" }, ""); muda({ esp: "" }); }
    },
    estado: function (s) { // voltou ou avançou no navegador
      if (raiz.classList.contains("mapa-g")) amplia(false);
      if (s.tela !== "medico" && (s.esp || "") !== filtro.esp) muda({ esp: s.esp || "" });
      if (s.tela === "medico" && s.medico && s.medico !== ficha.id + ":" + (ficha.area || "")) { var p = s.medico.split(":"); desenhaFicha(p[0], p[1]); }
    },
    chegou: function (j) { // a lista de quem atende
      if (j) { leAgenda(j); estado = "ok"; } else estado = "fora";
      desenha();
      if (A.atual() === "medico" && ficha.id) desenhaFicha(ficha.id, ficha.area);
      if (A.atual() === "buscar" || A.atual() === "medico") comeca();
    },
    mudou: function () { monta(); desenha(); tela(A.atual()); if (!PC.matches && A.atual() === "medico") A.ir("buscar", true); },
  };

  var s = history.state || {};
  if (s.tela === "buscar" && s.esp) filtro.esp = s.esp;
  monta();
  desenha();
  tela(A.atual());
  if (A.atual() === "medico" && s.medico && PC.matches) desenhaFicha(s.medico.split(":")[0], s.medico.split(":")[1]);
  else if (A.atual() === "medico") A.ir("buscar", true);
  if (A.agenda || A.semAgenda) window.cdMedicos.chegou(A.agenda || null);
})();
