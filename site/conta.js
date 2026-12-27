// contador de acessos: soma 1 por visita, sem cookie, sem identificar ninguém. Só no site e no jogo do navegador; os aplicativos não contam
(function () {
  var A = 'https://abacus.jasoncameron.dev/', N = 'snakeon.com.br', L = null, SS = null, jogo = /\/jogar\//.test(location.pathname);
  if (navigator.webdriver || !/^(www\.snakeon\.com\.br|oveelhafps-bit\.github\.io)$/.test(location.hostname)) return;
  try { L = localStorage; SS = sessionStorage; if (L.getItem('snakeon-dono') === '1') return; } catch (e) { return; }
  var hoje = function () { return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); };
  var soma = function (k) { [k, k + '-' + hoje()].forEach(function (c) { fetch(A + 'hit/' + N + '/' + c, { keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(function () { }); }); };
  setTimeout(function () { // espera um pouco: quem é levado do endereço antigo para o novo conta uma vez só
    try {
      if (!SS.getItem('snakeon-v')) { SS.setItem('snakeon-v', '1'); soma('acessos'); }
      var d = hoje(), u = L.getItem('snakeon-dia');
      if (u !== d) { L.setItem('snakeon-dia', d); fetch(A + 'hit/' + N + '/pessoas-' + d, { keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(function () { }); if (!u) fetch(A + 'hit/' + N + '/pessoas', { keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(function () { }); }
      if (jogo && !SS.getItem('snakeon-j')) { SS.setItem('snakeon-j', '1'); soma('jogo'); }
    } catch (e) { }
  }, 3000);
})();
