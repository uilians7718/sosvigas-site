/* SOS Vigas — formulário de orçamento → planilha → WhatsApp.
   Para gravar os contatos numa planilha Google, publique o arquivo apps-script.gs
   (veja LEIA-ME.md) e cole a URL gerada em SHEET_URL. */
{
  const CFG = {
    whats: '5571991037718',
    msg: 'Olá, tudo bem? Estou interessado em conhecer o portfólio de vocês.',
    sheet: 'https://script.google.com/macros/s/AKfycbz0r6eXt3rpt_NL-HwaGKl10uEPpYlQacabS_emjzNG2OFhmOlJfj3toajhgTr3EsDupA/exec'
  };
  const waUrl = (m = CFG.msg) => `https://wa.me/${CFG.whats}?text=${encodeURIComponent(m)}`;

  // Links de WhatsApp diretos (botão flutuante, "chamar no WhatsApp" etc.)
  for (const a of document.querySelectorAll('[data-wa]')) {
    a.href = waUrl(a.dataset.wa || CFG.msg);
    a.target = '_blank';
    a.rel = 'noopener';
  }

  // Canal de origem pelo link (ex.: ?utm_source=instagram)
  const guessCanal = () => {
    let q;
    try { q = new URLSearchParams(location.search); } catch { return ''; }
    const s = (q.get('utm_source') || q.get('origem') || '').toLowerCase();
    const m = (q.get('utm_medium') || '').toLowerCase();
    if (!s) return '';
    if (s.includes('insta') || s === 'ig') return 'Instagram';
    if (s.includes('face') || s === 'fb') return 'Facebook';
    if (s.includes('gmn') || s.includes('maps') || s.includes('business')) return 'Google Meu Negócio';
    if (s.includes('google')) return (m.includes('cpc') || m.includes('ads') || q.get('gclid')) ? 'Anúncio do Google' : 'Busca no Google';
    return '';
  };

  const mask = v => {
    const d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  };

  for (const form of document.querySelectorAll('form.orc')) {
    const canal = form.querySelector('[name=canal]');
    const g = guessCanal();
    if (g && canal) canal.value = g;
    const tel = form.querySelector('[name=telefone]');
    if (tel) tel.addEventListener('input', () => { tel.value = mask(tel.value); });
    const done = form.parentElement.querySelector('.done');

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const err = form.querySelector('.err');
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      const digits = (data.telefone || '').replace(/\D/g, '');
      let problem = '';
      if (!data.nome.trim()) problem = 'Informe seu nome.';
      else if (!/^\S+@\S+\.\S+$/.test(data.email.trim())) problem = 'Confira o e-mail.';
      else if (digits.length < 10) problem = 'Confira o telefone com DDD.';
      else if (!data.canal) problem = 'Conte por onde nos conheceu.';
      if (problem) { err.textContent = problem; return; }
      err.textContent = '';
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      btn.textContent = 'Enviando…';

      const rec = { ...data, pagina: location.pathname, data: new Date().toLocaleString('pt-BR') };
      const aviso = '';
      if (CFG.sheet) {
        try {
          await fetch(CFG.sheet, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(rec) });
        } catch { /* segue para o WhatsApp mesmo se a planilha falhar */ }
      }
      try { window.gtag && gtag('event', 'generate_lead', { method: data.canal }); } catch {}

      const url = waUrl();
      if (done) {
        done.querySelector('a').href = url;
        let nota = done.querySelector('.nota-previa');
        if (aviso) {
          if (!nota) { nota = document.createElement('p'); nota.className = 'nota-previa'; done.append(nota); }
          nota.textContent = aviso;
        } else if (nota) nota.remove();
        form.hidden = true;
        done.hidden = false;
      }
      // No site publicado abre o WhatsApp direto; numa pré-visualização em moldura fica o botão.
      let top = false;
      try { top = window.self === window.top; } catch {}
      if (top) location.href = url;
    });
  }
}
