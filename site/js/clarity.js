/* Clínica Dias: aviso de cookies e Microsoft Clarity (mapa de calor e gravação da visita).

   1. O Clarity entra junto com o "Aceitar" do aviso de cookies. Sem resposta ou com recusa, nada dele é carregado.
      O aviso é curto de propósito; a explicação completa fica em privacidade.html#analise.
   2. Este arquivo NÃO entra em agendamentos.html (área do paciente) nem no passeio/.
   3. A gravação para quando a janela de agendar abre (o agenda.js chama cdClarity.parar()) e só volta na próxima
      página: depois de usada, a janela guarda dados do paciente no HTML mesmo fechada. Se a janela abrir antes de este
      arquivo chegar (internet lenta), o agenda.js deixa window.cdAgendou marcado e a gravação nem começa.
   4. Só envia dados no domínio da clínica. No computador o aviso aparece, mas nada é enviado.

   A escolha fica no localStorage (cd-cookies = "sim" ou "nao"). Um botão com data-cookies-escolha reabre o aviso. */
(function () {
  "use strict";

  var PROJETO = "zxon6lgspf"; // projeto "Clínica Dias" em clarity.microsoft.com
  var CHAVE = "cd-cookies";
  var NO_AR = /(^|\.)clinicadias\.com$/.test(location.hostname);
  var ligado = false;
  var parado = false;
  var aviso = null;

  function escolha() {
    try { return localStorage.getItem(CHAVE); } catch (e) { return null; }
  }

  /* ------------------------------------------------------------ Clarity */

  // guarda os comandos até o Clarity carregar, como no código oficial
  function fila() {
    (fila.q = fila.q || []).push(arguments);
  }

  function ligar() {
    if (ligado || parado || !NO_AR) return;
    ligado = true;
    window.clarity = fila;
    fila("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" }); // o aceite vale para análise, não para publicidade
    var s = document.createElement("script");
    s.async = true;
    s.crossOrigin = "anonymous"; // sem isto, a resposta da Microsoft grava também um cookie dela (CLID)
    s.src = "https://www.clarity.ms/tag/" + PROJETO;
    document.head.appendChild(s);
  }

  /* Para a gravação e não deixa voltar nesta página. O Clarity religa sozinho em alguns casos (botão Voltar do
     navegador, muito tempo parado) e, ao religar, obedece primeiro ao que está na fila. Por isso sempre fica um
     "stop" esperando nela. */
  function parar() {
    if (parado) return;
    parado = true;
    if (!ligado) return;
    if (window.clarity === fila) { // ainda não terminou de carregar: com "v", ele acha que já existe e não começa
      window.clarity = function () {};
      window.clarity.v = "parado";
      return;
    }
    window.clarity("stop");
    setInterval(function () {
      var c = window.clarity;
      if (c.v || !c.q || !c.q.length) c("stop"); // "v" só existe com ele ligado
    }, 250);
  }

  function apagarCookies() {
    ["_clck", "_clsk"].forEach(function (nome) {
      ["", "; domain=" + location.hostname, "; domain=." + location.hostname].forEach(function (dominio) {
        document.cookie = nome + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + dominio;
      });
    });
  }

  /* ------------------------------------------------------------ aviso de cookies */

  function montar() {
    aviso = document.createElement("section");
    aviso.className = "aviso-cookies";
    aviso.setAttribute("aria-label", "Aviso de cookies");
    aviso.hidden = true;
    aviso.innerHTML =
      '<p>Usamos cookies para melhorar a sua experiência e analisar o uso do site. Ao aceitar, você concorda com a nossa <a href="/privacidade.html#analise">política de privacidade</a>.</p>' +
      '<div class="aviso-cookies__acoes">' +
      '<button type="button" class="botao botao-linha" data-resposta="nao">Recusar</button>' +
      '<button type="button" class="botao" data-resposta="sim">Aceitar</button></div>';
    aviso.addEventListener("click", function (e) {
      var b = e.target.closest("[data-resposta]");
      if (b) responder(b.getAttribute("data-resposta"));
    });
    document.body.appendChild(aviso);
  }

  function mostrar(focar) {
    if (!aviso) montar();
    function abrir() {
      aviso.hidden = false;
      requestAnimationFrame(function () {
        aviso.classList.add("aberto");
        if (focar) aviso.querySelector("[data-resposta]").focus({ preventScroll: true });
      });
    }
    if (document.querySelector("link[data-aviso-css]")) return abrir();
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/css/aviso.css?v=1";
    css.setAttribute("data-aviso-css", "");
    css.onload = abrir;
    document.head.appendChild(css);
  }

  function responder(resposta) {
    try { localStorage.setItem(CHAVE, resposta); } catch (e) { /* sem armazenamento: pergunta de novo na próxima página */ }
    aviso.classList.remove("aberto");
    aviso.hidden = true;
    pintar();
    if (resposta === "sim") return ligar();
    apagarCookies();
    if (ligado) location.reload(); // recusou depois de ter aceitado: a página volta sem o Clarity
  }

  // política de privacidade: mostra a escolha atual
  function pintar() {
    var estado = document.querySelector("[data-cookies-estado]");
    if (!estado) return;
    estado.textContent = { sim: "Neste aparelho, os cookies estão aceitos.", nao: "Neste aparelho, os cookies estão recusados." }[escolha()] || "";
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-cookies-escolha]")) mostrar(true);
  });

  window.cdClarity = { parar: parar };
  if (window.cdAgendou) parar(); // a janela de agendar abriu antes de este arquivo chegar

  pintar();
  if (escolha() === "sim") ligar();
  else if (escolha() === "nao") apagarCookies();
  else mostrar(false);
})();
