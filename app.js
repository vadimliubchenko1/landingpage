'use strict';

window.dataLayer = window.dataLayer || [];

(() => {
  /* --- Interactive Hero Language Preview --- */
  const previewTranslations = {
    uk: {
      url: 'yourshop.com/products/nomad-backpack',
      status: 'Перекладено автоматично · SEO готове',
      title: 'Шкіряний рюкзак Nomad 20L',
      desc: 'Водонепроникна натуральна шкіра, відділення для ноутбука 16″ та довічна гарантія на фурнітуру.',
      price: '€149',
      cta: 'Додати в кошик',
    },
    en: {
      url: 'yourshop.com/en/products/nomad-leather-backpack',
      status: 'Auto-translated · SEO ready',
      title: 'Nomad 20L Leather Backpack',
      desc: 'Water-resistant full-grain leather, padded 16″ laptop sleeve, and lifetime hardware warranty.',
      price: '$159',
      cta: 'Add to cart',
    },
    de: {
      url: 'yourshop.com/de/products/nomad-lederrucksack',
      status: 'Automatisch übersetzt · SEO bereit',
      title: 'Lederrucksack Nomad 20L',
      desc: 'Wasserabweisendes Echtleder, gepolstertes 16″-Laptopfach und lebenslange Garantie auf Beschläge.',
      price: '149 €',
      cta: 'In den Warenkorb',
    },
    fr: {
      url: 'yourshop.com/fr/products/sac-a-dos-cuir-nomad',
      status: 'Traduit automatiquement · SEO prêt',
      title: 'Sac à dos en cuir Nomad 20L',
      desc: 'Cuir véritable résistant à l’eau, compartiment ordinateur 16″ et garantie à vie sur les fermoirs.',
      price: '149 €',
      cta: 'Ajouter au panier',
    },
    pl: {
      url: 'yourshop.com/pl/products/skorzany-plecak-nomad',
      status: 'Przetłumaczono automatycznie · SEO gotowe',
      title: 'Skórzany plecak Nomad 20L',
      desc: 'Wodoodporna skóra naturalna, przegroda na laptopa 16″ oraz dożywotnia gwarancja na okucia.',
      price: '649 zł',
      cta: 'Dodaj do koszyka',
    },
    es: {
      url: 'yourshop.com/es/products/mochila-cuero-nomad',
      status: 'Traducido automáticamente · SEO listo',
      title: 'Mochila de cuero Nomad 20L',
      desc: 'Cuero natural resistente al agua, compartimento para portátil de 16″ y garantía de por vida.',
      price: '149 €',
      cta: 'Añadir al carrito',
    },
  };

  const langButtons = Array.from(document.querySelectorAll('.lang-pill'));
  const previewEls = {
    url: document.getElementById('preview-url'),
    status: document.getElementById('preview-status'),
    title: document.getElementById('preview-title'),
    desc: document.getElementById('preview-desc'),
    price: document.getElementById('preview-price'),
    cta: document.getElementById('preview-cta'),
  };

  const setPreviewLang = (lang) => {
    const data = previewTranslations[lang];
    if (!data) return;
    langButtons.forEach((btn) => {
      btn.setAttribute('aria-selected', btn.dataset.lang === lang ? 'true' : 'false');
    });
    previewEls.url.textContent = data.url;
    previewEls.status.textContent = data.status;
    previewEls.title.textContent = data.title;
    previewEls.desc.textContent = data.desc;
    previewEls.price.textContent = data.price;
    previewEls.cta.textContent = data.cta;
  };

  langButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => setPreviewLang(btn.dataset.lang));
    btn.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const nextIdx = (idx + (event.key === 'ArrowRight' ? 1 : -1) + langButtons.length) % langButtons.length;
      langButtons[nextIdx].focus();
      setPreviewLang(langButtons[nextIdx].dataset.lang);
    });
  });

  /* --- Pricing CTA focus helper --- */
  const selectStarterBtn = document.getElementById('select-starter-btn');
  const nameInput = document.getElementById('name');
  if (selectStarterBtn && nameInput) {
    selectStarterBtn.addEventListener('click', () => {
      setTimeout(() => nameInput.focus({ preventScroll: true }), 250);
    });
  }

  /* --- Signup Form Validation & Accessible Error Announcement --- */
  const form = document.getElementById('signup-form');
  const emailInput = document.getElementById('email');
  const submitBtn = document.getElementById('submit-btn');
  const successBanner = document.getElementById('signup-success');
  const successMessage = document.getElementById('success-message');
  const resetFormBtn = document.getElementById('reset-form-btn');

  if (!form || !nameInput || !emailInput) return;

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Single polite live region for announcing errors on blur
  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);

  let announceTimer;
  const touchedFields = new WeakSet();

  const linkError = (input, shown) => {
    const errorId = input.dataset.error;
    if (!errorId) return;
    const ids = (input.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
    else input.removeAttribute('aria-describedby');
  };

  const announceFieldError = (input, message) => {
    const labelText = input.labels?.[0]?.textContent?.replace(/\*/g, '').trim() || '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announceTimer = setTimeout(() => {
      announcer.textContent = labelText ? `${labelText}: ${message}` : message;
    }, 300);
  };

  const getFieldError = (input) => {
    const value = input.value.trim();
    if (input === nameInput) {
      if (!value) return "Введіть ваше ім'я.";
      return '';
    }
    if (input === emailInput) {
      if (!value) return 'Введіть вашу електронну адресу.';
      if (input.validity.typeMismatch || !EMAIL_PATTERN.test(value)) {
        return 'Введіть коректну електронну адресу у форматі you@store.com.';
      }
      return '';
    }
    return '';
  };

  const validateField = (input, { showVisual = true, announce = false } = {}) => {
    const errorText = getFieldError(input);
    const errorEl = document.getElementById(input.dataset.error);
    input.setCustomValidity(errorText);

    const isValid = !errorText;

    if (showVisual) {
      input.classList.toggle('is-invalid', !isValid);
      input.classList.toggle('is-valid', isValid);
      input.setAttribute('aria-invalid', isValid ? 'false' : 'true');
      linkError(input, !isValid);

      if (errorEl) {
        const textNode = errorEl.querySelector('span:last-child');
        if (textNode && errorText) textNode.textContent = errorText;
        errorEl.hidden = isValid;
      }

      if (!isValid && announce) {
        announceFieldError(input, errorText);
      }
    }

    return isValid;
  };

  const fields = [nameInput, emailInput];

  fields.forEach((input) => {
    input.addEventListener('input', () => {
      touchedFields.add(input);
      // Clear errors as soon as the user fixes them; do not yell while typing initially.
      if (input.classList.contains('is-invalid')) {
        validateField(input, { showVisual: true, announce: false });
      }
    });

    input.addEventListener('blur', () => {
      if (touchedFields.has(input)) {
        validateField(input, { showVisual: true, announce: true });
      }
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    let firstInvalid = null;
    fields.forEach((input) => {
      touchedFields.add(input);
      const valid = validateField(input, { showVisual: true, announce: false });
      if (!valid && !firstInvalid) {
        firstInvalid = input;
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const userName = nameInput.value.trim();
    const userEmail = emailInput.value.trim();

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({event: "generate_lead", plan: "starter"});

    if (successMessage) {
      successMessage.textContent = `Дякуємо, ${userName}! Інструкцію з підключення тарифу Starter ($19/місяць) підготовлено для ${userEmail}.`;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Заявку надіслано';
    }

    if (successBanner) {
      successBanner.hidden = false;
      successBanner.focus();
    }
  });

  if (resetFormBtn) {
    resetFormBtn.addEventListener('click', () => {
      form.reset();
      fields.forEach((input) => {
        touchedFields.delete(input);
        input.setCustomValidity('');
        input.classList.remove('is-invalid', 'is-valid');
        input.setAttribute('aria-invalid', 'false');
        linkError(input, false);
        const errorEl = document.getElementById(input.dataset.error);
        if (errorEl) errorEl.hidden = true;
      });
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Зареєструватися на Starter — $19/місяць';
      }
      if (successBanner) {
        successBanner.hidden = true;
      }
      nameInput.focus();
    });
  }
})();
