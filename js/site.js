'use strict';

const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('#main-nav');
document.documentElement.classList.add('menu-ready');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
}

menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') === 'false'));
menu.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    if (menuButton.getClientRects().length) menuButton.focus();
  }
});

if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('motion-ready');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0, rootMargin: '0px 0px 12% 0px' });

  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
}

const filters = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('.card[data-category]')];
const resultCount = document.querySelector('.result-count');

for (const filter of filters) {
  filter.addEventListener('click', () => {
    const category = filter.dataset.filter;
    let visible = 0;
    for (const button of filters) button.setAttribute('aria-pressed', String(button === filter));
    for (const card of cards) {
      const matches = category === 'all' || card.dataset.category === category;
      card.classList.toggle('is-returning', matches && card.hidden);
      card.hidden = !matches;
      if (matches) visible += 1;
    }
    resultCount.textContent = visible + ' из ' + cards.length;
  });
}

const objectDialog = document.querySelector('.object-dialog');
if (objectDialog) {
  const closeButton = objectDialog.querySelector('.close-dialog');
  const dialogContent = objectDialog.querySelector('.dialog-content');
  let lastTrigger;

  for (const trigger of document.querySelectorAll('[data-open]')) {
    trigger.addEventListener('click', () => {
      const template = document.getElementById('detail-' + trigger.dataset.open);
      dialogContent.replaceChildren(template.content.cloneNode(true));
      lastTrigger = trigger;
      objectDialog.showModal();
      closeButton.focus();
    });
  }
  closeButton.addEventListener('click', () => objectDialog.close());
  objectDialog.addEventListener('click', event => {
    if (event.target === objectDialog) objectDialog.close();
  });
  objectDialog.addEventListener('close', () => lastTrigger?.focus());
}

const timelineTabs = [...document.querySelectorAll('.year-nav [role="tab"]')];

function selectYear(selectedTab) {
  for (const tab of timelineTabs) {
    const selected = tab === selectedTab;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
  }
}

timelineTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectYear(tab));
  tab.addEventListener('keydown', event => {
    const nextIndex = {
      ArrowLeft: (index + timelineTabs.length - 1) % timelineTabs.length,
      ArrowRight: (index + 1) % timelineTabs.length,
      Home: 0,
      End: timelineTabs.length - 1,
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    selectYear(timelineTabs[nextIndex]);
    timelineTabs[nextIndex].focus();
  });
});

const tourData = [
  {
    category: 'Память',
    title: 'Зал памяти',
    asset: 'echo',
    alt: 'Прозрачное голубое кольцо на тёмном постаменте',
    description: 'Если бы из старого квартала удалось унести только одну запись, какой звук вы бы сохранили?',
    choices: ['Голоса жителей', 'Звон последнего трамвая'],
  },
  {
    category: 'Природа',
    title: 'Зал природы',
    asset: 'seed',
    alt: 'Папоротник в светящейся зелёной капсуле',
    description: 'В капсуле выросло столько папоротников, что часть уже можно высадить. Куда вы отправите первые ростки?',
    choices: ['В школьный сад', 'Под городские окна'],
  },
  {
    category: 'Город',
    title: 'Зал города',
    asset: 'fabric',
    alt: 'Бордовая ткань, сложенная в объёмную волну',
    description: 'Осталось полотно на одну крышу. Какому месту вы поможете пережить следующую бурю?',
    choices: ['Районной библиотеке', 'Открытому рынку'],
  },
];

const tourStage = document.getElementById('tour-stage');
if (tourStage) {
  const tourKey = 'sloy.tour.v1';
  const route = [...document.querySelectorAll('[data-step]')];
  const meter = document.querySelector('progress');
  const meterText = document.querySelector('[data-progress-label]');
  let answers = [];
  try {
    const saved = JSON.parse(localStorage.getItem(tourKey));
    if (Array.isArray(saved) && saved.length <= tourData.length &&
        saved.every((choice, index) => Number.isInteger(choice) && tourData[index].choices[choice] !== undefined)) {
      answers = saved;
    }
  } catch {
    // A blocked or damaged local archive should never interrupt the tour.
  }

  function showTour(focusTitle = false) {
    const index = answers.length;
    const scene = tourData[index];
    meter.value = index;
    meterText.textContent = index + ' / ' + tourData.length;
    route.forEach((item, step) => {
      item.classList.toggle('is-complete', step < index);
      if (step === index) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });

    if (scene) {
      tourStage.innerHTML =
        '<article class="tour-panel"><img src="assets/' + scene.asset + '.webp" srcset="assets/' +
        scene.asset + '-small.webp 600w, assets/' + scene.asset + '.webp 1200w" sizes="(max-width: 630px) 100vw, 50vw" alt="' +
        scene.alt + '"><div><p class="eyebrow">Зал ' + (index + 1) + ' из ' + tourData.length +
        '</p><h2 tabindex="-1">' + scene.title + '</h2><p>' + scene.description +
        '</p><div class="tour-choices">' + scene.choices.map((choice, choiceIndex) =>
          '<button type="button" class="button secondary" data-choice="' + choiceIndex + '">' + choice + '</button>'
        ).join('') + '</div></div></article>';
    } else {
      const fragments = tourData.map((hall, hallIndex) =>
        '<div><dt>' + hall.category + '</dt><dd>' + hall.choices[answers[hallIndex]] + '</dd></div>'
      ).join('');
      tourStage.innerHTML =
        '<article class="tour-summary"><p class="eyebrow">Экскурсия завершена</p><h2 tabindex="-1">Ваш слой будущего</h2>' +
        '<p>Три фрагмента, которые вы решили сохранить.</p><dl class="tour-record">' + fragments +
        '</dl><div class="actions"><a class="button primary" href="collection.html">К коллекции</a>' +
        '<button type="button" class="button secondary" data-restart>Начать заново</button></div></article>';
    }

    if (focusTitle) tourStage.querySelector('h2').focus();
  }

  tourStage.addEventListener('click', event => {
    const restart = event.target.closest('[data-restart]');
    const choice = event.target.closest('[data-choice]');
    if (restart) answers = [];
    else if (choice && tourData[answers.length]) answers.push(Number(choice.dataset.choice));
    else return;

    try {
      localStorage.setItem(tourKey, JSON.stringify(answers));
    } catch {
      // The current visit still works with in-memory progress.
    }
    showTour(true);
  });

  showTour();
}

const form = document.querySelector('.contact-form');
if (form) {
  const fields = ['name', 'email', 'message'].map(name => form.elements.namedItem(name));
  const status = form.querySelector('.form-status');
  const fieldMessages = {
    name: field => field.value.trim().length < 2 ? 'Введите имя длиной от двух символов.' : '',
    email: field => {
      const value = field.value.trim();
      return !value || field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ? 'Введите адрес, например name@example.com.' : '';
    },
    message: field => field.value.trim().length < 10 ? 'Напишите хотя бы 10 символов.' : '',
  };

  function showFieldError(field) {
    const error = field.validity.tooLong ? 'Сократите текст в этом поле.' : fieldMessages[field.name](field);
    document.getElementById(field.id + '-error').textContent = error;
    if (error) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return error;
  }

  for (const field of fields) {
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid')) showFieldError(field);
      if (status.textContent) status.textContent = '';
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    status.textContent = '';
    const invalidFields = fields.filter(showFieldError);
    if (invalidFields.length) {
      invalidFields[0].focus();
      return;
    }
    const feedback = Object.fromEntries(fields.map(field => [field.name, field.value.trim()]));
    try {
      localStorage.setItem('sloy.feedback.v1', JSON.stringify(feedback));
      form.reset();
      status.textContent = 'Спасибо! Отзыв сохранён в этом браузере.';
    } catch {
      status.textContent = 'Браузер заблокировал сохранение. Ваш текст остался в форме.';
    }
  });
}
