(function () {
  // Ano atual no rodapé
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Rastreia cliques nos botões de WhatsApp (funciona se GTM, GA4 ou Meta Pixel forem instalados depois)
  document.querySelectorAll('.js-wa').forEach(function (link) {
    link.addEventListener('click', function () {
      var where = link.getAttribute('data-cta') || 'desconhecido';
      try {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'whatsapp_click', cta_location: where });
        if (typeof window.gtag === 'function') window.gtag('event', 'whatsapp_click', { cta_location: where });
        if (typeof window.fbq === 'function') window.fbq('track', 'Contact', { content_name: where });
      } catch (e) { /* rastreamento nunca deve bloquear o clique */ }
    });
  });
})();
