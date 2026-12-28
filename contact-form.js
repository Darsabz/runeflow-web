(() => {
  const dialog = document.createElement('dialog');
  dialog.className = 'contact-dialog';
  dialog.setAttribute('aria-labelledby', 'contact-title');
  dialog.innerHTML = `<button class="contact-close" type="button" aria-label="Close contact form">×</button>
    <p class="eyebrow">LET’S BUILD WHAT’S NEXT</p><h2 id="contact-title">Talk to RuneFlow.</h2>
    <p class="contact-intro">Tell us what you’d like your digital workforce to do.</p>
    <form class="contact-form">
      <div class="contact-grid"><label>Your name<input name="name" autocomplete="name" required maxlength="120" placeholder="Full name"></label><label>Email<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="you@company.com"></label></div>
      <label>Company <span>(optional)</span><input name="company" autocomplete="organization" maxlength="160" placeholder="Company or team"></label>
      <label>What would you like to explore?<select name="interest"><option>Digital workers for my business</option><option>Product walkthrough</option><option>Partnership</option><option>Something else</option></select></label>
      <label>Your message<textarea name="message" rows="4" required maxlength="5000" placeholder="Your goals, your workflow, or a question for us…"></textarea></label>
      <div class="contact-honey" aria-hidden="true"><label>Leave this empty<input name="_honey" tabindex="-1" autocomplete="off"></label></div>
      <p class="contact-privacy">Your details are sent securely via FormSubmit so the RuneFlow team can reply. Please don’t include confidential information.</p>
      <p class="contact-status" role="status" aria-live="polite"></p>
      <button class="button primary contact-send" type="submit">Send message <span aria-hidden="true">↗</span></button>
      <a class="contact-direct" href="mailto:founder@runeflow.ai">Or email founder@runeflow.ai</a>
    </form>
    <div class="contact-success" hidden><div class="contact-check" aria-hidden="true">✓</div><h3>Thanks for reaching out.</h3><p>Your inquiry has been submitted to RuneFlow. We’ll reply to the email you provided.</p><button type="button" class="button primary contact-done">Back to exploring</button></div>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const status = dialog.querySelector('.contact-status');
  const send = dialog.querySelector('.contact-send');
  let busy = false;
  const close = () => dialog.close();
  dialog.querySelector('.contact-close').addEventListener('click', close);
  dialog.querySelector('.contact-done').addEventListener('click', close);
  dialog.addEventListener('click', event => { if(event.target === dialog) { const r=dialog.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) close(); } });
  dialog.addEventListener('close', () => document.documentElement.classList.remove('contact-open'));
  document.querySelectorAll('a[data-contact-open]').forEach(link => {
    if(dialog.contains(link)) return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      event.preventDefault();
      if(!busy && form.hidden) { form.reset(); form.hidden=false; dialog.querySelector('.contact-success').hidden=true; status.textContent=''; }
      dialog.showModal(); document.documentElement.classList.add('contact-open');
    });
  });
  if(location.hash === '#contact') {
    dialog.showModal(); document.documentElement.classList.add('contact-open');
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if(busy || !form.reportValidity()) return;
    const data=Object.fromEntries(new FormData(form));
    for(const key of ['name','email','company','message']) data[key]=data[key].trim();
    if(!data.name || !data.message) { status.textContent='Please enter your name and a message.'; return; }
    if(data._honey) return;
    busy=true; send.disabled=true; send.textContent='Sending…'; status.textContent=''; delete status.dataset.state; form.setAttribute('aria-busy','true');
    const outcome = await RuneFlowContactDelivery.submitInquiry({
      ...data, _subject:'RuneFlow — new website inquiry', _template:'table',
      _url:'https://runeflow.ai/', source:location.origin+location.pathname
    }, {onSlow:() => {
      status.dataset.state='pending';
      status.textContent='Confirmation is taking a little longer. Please keep this open; there’s no need to send again.';
    }});
    busy=false; send.disabled=false; send.textContent='Send message'; form.removeAttribute('aria-busy');
    // A rendering/focus error must never turn an accepted request into a delivery error.
    if(outcome.state === 'confirmed') {
      status.textContent=''; delete status.dataset.state;
      form.hidden=true; dialog.querySelector('.contact-success').hidden=false;
      if(dialog.open) dialog.querySelector('.contact-done').focus();
      return;
    }
    status.dataset.state=outcome.state;
    if(outcome.state === 'rejected') {
      status.textContent=outcome.reason === 'rate-limit'
        ? 'The email service is receiving too many requests. Please wait a few minutes or email us directly below.'
        : 'The email service did not accept this submission. Your message is still here. Please email us directly below.';
    } else {
      status.textContent='Confirmation is delayed. Your message may already be on its way, so please avoid sending it again right away. Your text is saved in this form; you can also email us directly below.';
      send.textContent='Send again';
    }
  });
})();
