/* Clínica Dias no celular: o que as páginas de dentro (Meus agendamentos, A clínica, Atendimento, Privacidade e página não
   encontrada) têm em comum. Voltar, cor da hora, lista que abre e a janela de agendar com o voltar do celular, que
   desfaz um passo por vez. Nas telas do início quem faz isso é o app.js. */
(function () {
  "use strict";

  var raiz = document.documentElement;
  var QUIETO = matchMedia("(prefers-reduced-motion: reduce)");
  function $(s, r) { return (r || document).querySelector(s); }

  /* ------------------------------------------------------------ hora e bateria: claras em cima de foto escura */

  var tema = $("meta[name=theme-color]"), corDaFoto = tema.content, depois = raiz.getAttribute("data-cor-depois");
  function escura(cor) {
    var n = parseInt(cor.slice(1), 16);
    return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 < 150;
  }
  function tom() {
    var cor = raiz.classList.contains("agendando") ? "#F3F5F7" : depois && raiz.classList.contains("fundo") ? depois : corDaFoto;
    tema.content = cor;
    raiz.classList.toggle("topo-claro", escura(cor));
  }
  // para o agendamentos.js, que troca de tela sem trocar de página
  window.cdTema = function (cor) { corDaFoto = cor; tom(); };
  if (depois) window.addEventListener("scroll", function () { // passou da foto
    var foto = $(".foto-alta") || $(".capa-topo"), fundo = window.scrollY > foto.offsetHeight * ($(".foto-alta") ? .8 : .5);
    if (fundo !== raiz.classList.contains("fundo")) { raiz.classList.toggle("fundo", fundo); tom(); }
  }, { passive: true });
  tom();

  /* ------------------------------------------------------------ voltar, descer e listas que abrem */

  // abre a parte da lista que o endereço pede (o aviso de cookies aponta para privacidade.html#analise)
  function abreParte(id, semAnimar) {
    var parte = id && document.getElementById(id);
    if (!parte) return false;
    if (parte.tagName === "DETAILS") parte.open = true;
    parte.scrollIntoView({ block: "start", behavior: semAnimar || QUIETO.matches ? "auto" : "smooth" });
    return true;
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-volta],[data-desce],a[href^='#']");
    if (!t || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (t.hasAttribute("data-desce")) {
      return t.closest(".capa-topo").nextElementSibling.scrollIntoView({ behavior: QUIETO.matches ? "auto" : "smooth", block: "start" });
    }
    if (t.hasAttribute("data-volta")) { // veio do próprio site: volta para onde estava, na mesma altura
      if (document.referrer.indexOf(location.origin + "/") !== 0 || history.length < 2) return;
      e.preventDefault();
      return history.back();
    }
    if (abreParte(t.getAttribute("href").slice(1))) e.preventDefault();
  });
  if (location.hash) abreParte(location.hash.slice(1), true);
  window.addEventListener("hashchange", function () { abreParte(location.hash.slice(1)); });

  // privacidade: diz no alto da página o que a pessoa escolheu neste aparelho
  var aqui = $("[data-cookies-aqui]");
  function pintaCookies() {
    var v = null;
    try { v = localStorage.getItem("cd-cookies"); } catch (e) { /* sem armazenamento */ }
    aqui.textContent = { sim: "Aceitos neste aparelho.", nao: "Recusados neste aparelho." }[v] || "Você ainda não escolheu neste aparelho.";
  }
  if (aqui) {
    pintaCookies();
    document.addEventListener("click", function (e) { if (e.target.closest("[data-resposta]")) setTimeout(pintaCookies, 0); });
  }

  /* ------------------------------------------------------------ janela de agendar (js/agenda.js)
     Igual ao app.js: cada passo para a frente entra no histórico, então o voltar do celular desfaz um por vez e, no
     primeiro, fecha a janela sem sair da página. */

  var agenda = $(".ag"), trilha = [];
  if (!agenda) return;
  function agendando() { return !agenda.hidden && raiz.style.overflow === "hidden"; }
  function passo() { return +agenda.getAttribute("data-passo"); }
  function acompanha() {
    var aberta = agendando(), s = history.state || {}, n = trilha.length, p = passo();
    if (aberta !== raiz.classList.contains("agendando")) {
      raiz.classList.toggle("agendando", aberta);
      tom();
      if (!aberta && agenda.classList.contains("is-feito")) window.dispatchEvent(new Event("cd-marcou"));
    }
    if (!aberta) {
      trilha = [];
      if (n && s.agenda) history.go(-s.agenda);
    } else if (!n) {
      trilha = [p];
      history.pushState({ agenda: 1 }, "");
    } else if (trilha[n - 1] < 0) { // a lista de médicos acabou de chegar: ainda é a primeira tela
      trilha[n - 1] = p;
    } else if (p > trilha[n - 1]) {
      trilha.push(p);
      history.pushState({ agenda: n + 1 }, "");
    } else if (p < trilha[n - 1]) { // Voltar da própria janela
      while (trilha.length > 1 && trilha[trilha.length - 2] >= p) trilha.pop();
      trilha[trilha.length - 1] = p;
      if (trilha.length < n) history.go(trilha.length - n);
    }
  }
  var olho = new MutationObserver(function () { setTimeout(acompanha, 0); });
  olho.observe(raiz, { attributes: true, attributeFilter: ["style"] });
  olho.observe(agenda, { attributes: true, attributeFilter: ["data-passo"] });

  window.addEventListener("popstate", function (e) {
    if (!agendando()) return;
    var n = (e.state || {}).agenda || 0;
    if (n >= trilha.length) return;
    if ($(".ag-marcando:not([hidden])", agenda)) return history.pushState({ agenda: trilha.length }, ""); // marcando: espera
    if (!n || agenda.classList.contains("is-feito")) {
      if (!n) trilha = [];
      return $(".ag-fechar", agenda).click();
    }
    trilha.length = Math.min(n, trilha.length);
    for (var i = 0; i < 7 && passo() > trilha[trilha.length - 1]; i++) $(".ag-voltar", agenda).click();
  });
  if (history.state && history.state.agenda) history.go(-history.state.agenda); // recarregou com a janela aberta
})();
