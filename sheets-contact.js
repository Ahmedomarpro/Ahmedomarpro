// Apps Script returns a postMessage acknowledgement only after saving the row.
(() => {
    const endpoint = window.PORTFOLIO_CONTACT_ENDPOINT;
    if (!endpoint) return;
    let url;
    try { url = new URL(endpoint); } catch { return; }
    if (url.origin !== 'https://script.google.com' || !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname)) return;
    const form = document.getElementById('contact-form');
    const button = form?.querySelector('button[type="submit"]');
    const note = document.getElementById('contact-form-note');
    if (!form || !button) return;
    button.textContent = 'Send request';
    note.textContent = 'Your request will be saved securely for follow-up. Please do not include sensitive information.';
    const status = document.createElement('p');
    status.className = 'contact-submit-status';
    status.setAttribute('role', 'status');
    form.append(status);
    const honeypot = document.createElement('input');
    honeypot.name = 'website';
    honeypot.type = 'text';
    honeypot.tabIndex = -1;
    honeypot.autocomplete = 'off';
    honeypot.setAttribute('aria-hidden', 'true');
    honeypot.className = 'contact-honeypot';
    form.append(honeypot);
    const iframe = document.createElement('iframe');
    iframe.name = 'portfolio-contact-response';
    iframe.title = 'Contact request response';
    iframe.hidden = true;
    document.body.append(iframe);
    let pending = false;
    let timer = null;
    let requestId = null;
    const ar = () => document.documentElement.lang === 'ar';
    const text = (en, arabic) => ar() ? arabic : en;
    const idleLabel = () => text('Send request', 'إرسال الطلب');
    const editable = [...form.querySelectorAll('input:not([type=hidden]),select,textarea')];
    const release = () => {
        pending = false;
        clearTimeout(timer);
        button.disabled = false;
        editable.forEach(control => { control.disabled = false; });
        button.textContent = idleLabel();
        form.removeAttribute('aria-busy');
    };
    form.addEventListener('input', () => {
        if (pending) return;
        requestId = null;
        status.textContent = '';
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (pending) return;
        const name = form.elements.namedItem('name');
        const job = form.elements.namedItem('jobTitle');
        name.setCustomValidity(name.value.trim() ? '' : text('Please enter your name.', 'يرجى إدخال الاسم.'));
        job.setCustomValidity(job.value.trim() ? '' : text('Please enter your job title.', 'يرجى إدخال المسمى الوظيفي.'));
        if (!form.reportValidity()) return;
        if (!requestId) requestId = crypto.randomUUID();
        const payload = new FormData(form);
        payload.set('requestId', requestId);
        payload.set('transport', 'iframe');
        payload.set('origin', location.origin);
        payload.set('language', document.documentElement.lang === 'ar' ? 'ar' : 'en');
        const transport = document.createElement('form');
        transport.method = 'POST';
        transport.action = endpoint;
        transport.target = iframe.name;
        transport.hidden = true;
        for (const [key, value] of payload) {
            const input = document.createElement('input');
            input.type = 'hidden'; input.name = key; input.value = value;
            transport.append(input);
        }
        pending = true;
        editable.forEach(control => { control.disabled = true; });
        button.disabled = true;
        button.textContent = text('Sending…', 'جارٍ الإرسال…');
        form.setAttribute('aria-busy', 'true');
        status.textContent = text('Saving your request…', 'جارٍ حفظ طلبك…');
        document.body.append(transport);
        transport.submit();
        transport.remove();
        timer = setTimeout(() => {
            release();
            status.textContent = text('We could not confirm whether your request was saved. Retry without changing the fields, or contact me by email.', 'تعذر التأكد من حفظ طلبك. أعد المحاولة دون تغيير البيانات، أو تواصل معي بالبريد الإلكتروني.');
        }, 30000);
    });
    window.addEventListener('message', event => {
        if (!/^https:\/\/(?:[a-z0-9-]+-)?script\.googleusercontent\.com$/.test(event.origin) && event.origin !== 'https://script.google.com') return;
        const data = event.data;
        if (!pending || !data || data.type !== 'portfolio-contact-result' || data.requestId !== requestId) return;
        release();
        if (data.ok === true) {
            form.reset(); requestId = null;
            status.textContent = text('Your request has been saved. Thank you for getting in touch.', 'تم حفظ طلبك بنجاح. شكرًا لتواصلك.');
        } else {
            status.textContent = text('Your request could not be saved. Please try again or contact me by email.', 'تعذر حفظ طلبك. حاول مرة أخرى أو تواصل معي بالبريد الإلكتروني.');
        }
    });
})();
