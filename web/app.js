import { t, sk, fmt, one, all, desk, notify, csv, ready } from './client.js';
import {
  places,
  cards,
  projects,
  wage,
  free,
  workers,
  time,
  END,
  FEE,
  GRANT,
  collectable,
  votes,
  totals,
  readyToSign,
  waitTime,
  deadline,
  pending as canCash,
} from './data.js';
import { landscape, sites, fruit, avatar } from './art.js';
import {
  portal,
  paySteps,
  ledgerPanel,
  openCounter,
  serviceLine,
  portalClick,
  portalOps,
  clearPortal,
  changePortalInput,
  updateClock,
  tabChanged,
  portalLabels,
  portalErrors,
  describe,
} from './family.js';
import { inCity, mealOps, mealTotals, deskQueue } from './data.js';
const root = one('#app');
const firstView = new URLSearchParams(location.search).get('tab');
let state,
  revision,
  tab = 'play',
  person = 0,
  place = 0,
  counter = 0,
  list = false,
  returnTask = null,
  showFilm = false;
const tr = (arr) => arr[sk ? 0 : 1],
  name = (k) => places[k][sk ? 'sk' : 'en'],
  kid = (i) => tr(cards[i]);
const badge = (i) => '#' + String(i + 1).padStart(2, '0');
const coin = (n) => '<span class="coin">' + fmt(n) + ' <i>T</i></span>';
const sym = {
  home: 'M2 11 12 3l10 8M5 10v11h14V10M9 21v-6h6v6',
  gate: 'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h3v3h4m-7 3h7v-2m0-4h-1',
  food: 'M4 3v6q0 3 4 3t4-3V3M8 3v18M20 3C14 6 14 14 20 14V3m0 11v7',
  play: 'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15M15 6v15',
  desk: 'M4 10v11h16V10M2 8l2-5h16l2 5v1a3 3 0 0 1-5 2 4 4 0 0 1-5 0 4 4 0 0 1-5 0 3 3 0 0 1-5-2zM9 21v-6h6v6',
  city: 'M3 9h18M2 21h20M6 9v9m6-9v9m6-9v9M2 7l10-5 10 5',
  clock: 'M12 5v7l4 2 M12 2a10 10 0 1 1-0.01 0',
  menu: 'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
  mark: 'M4 13l5 5L20 6',
  back: 'M19 12H5M12 5l-7 7 7 7',
  arrow: 'M4 12h15m-7-7 7 7-7 7',
  help: 'M12 2a10 10 0 1 1-.01 0M9 9a3 3 0 0 1 6 0c0 3-3 3-3 5M12 18v.1',
  download: 'M12 3v12M6 10l6 6 6-6M3 17v4h18v-4',
};
const icon = (key) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  sym[key] +
  '"/></svg>';
const btn = (action, txt, cls = '', disabled = false, extra = '') =>
  `<button data-do="${action}" class="${cls}" ${disabled ? 'disabled' : ''} ${extra}>${txt}</button>`;
const large = (action, title, disabled = false) =>
  btn(action, title + icon('arrow'), 'primary wide', disabled);
const row = (label, value) => `<div class="between"><span>${label}</span><b>${value}</b></div>`;
const meter = (a, b) =>
  '<div class="meter"><div style="width:' +
  Math.min(100, (a / Math.max(1, b)) * 100) +
  '%"></div></div>';
const num = (n, s) => '<div class="stat"><strong>' + n + '</strong><span>' + s + '</span></div>';
const prefix = (n) => '<span class="smallcap">' + n + '</span>';
const tabs = {
  play: t('Mesto', 'City'),
  home: t('Rodič', 'Parent'),
  gate: t('Matrika', 'Registry'),
  desk: t('Stanovište', 'Station'),
  food: t('Jedáleň', 'Canteen'),
  city: t('Organizátor', 'Organiser'),
};
if (Object.hasOwn(tabs, firstView)) tab = firstView;
function header() {
  return `<header><div class="brand">${fruit()}<div><b>Trnky</b><span>miniTrnava</span></div></div>
 <nav aria-label="${t('Pohľady', 'Views')}">${Object.entries(tabs)
   .map(([k, v]) => btn('tab:' + k, icon(k) + v, '', false, 'aria-pressed="' + (k === tab) + '"'))
   .join('')}</nav>
 <div class="clock">${icon('clock')} <b>${time(state.minute)}</b>${btn('tick', '+15', '', state.minute >= END, 'aria-label="' + t('Posuň čas o 15 minút', 'Advance by 15 minutes') + '"')}</div>
 ${btn('rules', icon('help'), 'help', false, 'aria-label="' + t('Ako hrať', 'How to play') + '"')}
 </header>`;
}
function identity() {
  const p = state.people[person];
  return `<div class="identity">${avatar(person)}<div><label for="person">${t('Herná karta', 'Player card')} ${badge(person)}</label>
 <select id="person">${cards.map((v, i) => `<option value="${i}"${i === person ? ' selected' : ''}>${tr(v)}</option>`).join('')}</select>
 </div><button type="button" class="purse" data-do="statement">${coin(p.wallet)}<small>${t('Výpis', 'Statement')}</small></button></div>`;
}
const available = (i) =>
  i < 5 && state.minute > END - 30
    ? t('Zatvorené', 'Closed')
    : i < 5
      ? t('Voľné miesta', 'Free places') + ' ' + free(state, i) + ' / ' + state.limits[i]
      : t('Služby mesta', 'City service');
function stationList() {
  return `<div class="stationList">${places.map((p, i) => btn('pick:' + i, '<i style="background:' + p.color + '"></i><b>' + name(i) + '</b><small>' + available(i) + '</small>', i === place ? 'chosen' : '')).join('')}</div>`;
}
function map() {
  return `<div class="scenery">${landscape(state.funded)}
 ${sites
   .map(([x, y], i) => {
     let stateClass = i === place ? 'picked' : '';
     const w = state.people[person].work;
     const job = w?.place === i,
       full = i < 5 && (!free(state, i) || state.minute > END - 30);
     return `<button data-do="pick:${i}" class="pin ${stateClass} ${job ? 'working' : ''}" style="left:${x / 10}%;top:${y / 7.1}%;--shade:${places[i].color}" aria-pressed="${place === i}" aria-description="${job ? t('Tvoja zmena', 'Your shift') : available(i)}"><span>${name(i)} ${job ? '<b aria-hidden="true">✓</b>' : i < 5 ? '<b class="' + (full ? 'closed' : '') + '">' + (full ? 0 : free(state, i)) + '</b>' : ''}</span></button>`;
   })
   .join('')}
 </div>`;
}
function voucher(v) {
  const pay = wage(v.mins);
  return `<section class="voucher">${prefix(t('Výplatný šek', 'Pay voucher') + ' · ' + badge(v.number - 1))}<h3>${kid(v.person)} · ${name(v.place)}</h3><small>${t('Vyzdvihnúť do ', 'Redeem by ') + time(deadline(v))}</small>
 ${row(time(v.start) + ' – ' + time(v.start + v.mins), v.mins + ' min')}${row(t('Hrubá mzda', 'Gross'), coin(pay.gross))}${row(t('Mestská daň', 'City tax') + ' · 25 %', '−' + coin(pay.tax))}${row(t('Na vyplatenie', 'Net pay'), coin(pay.net))}</section>`;
}
function election(isOperator) {
  const v = votes(state),
    max = Math.max(...v),
    p = state.people[person];
  const canPay = totals(state).funds >= GRANT;
  return projects
    .map((project, i) => {
      const selected = p.vote === i;
      return `<div class="candidate">${row(tr(project) + (selected && !isOperator ? ' ✓' : ''), v[i])}${meter(v[i], cards.length)}
  ${state.funded === i ? '<strong>' + t('Schválené', 'Approved') + '</strong>' : state.funded !== null ? '' : isOperator ? btn('fund:' + i, t('Schváliť', 'Approve') + ' · ' + coin(GRANT), 'small', !canPay || !v[i] || v[i] < max) : p.vote === null ? btn('vote:' + i, t('Hlasovať', 'Vote'), 'small') : ''}</div>`;
    })
    .join('');
}
function explore() {
  const p = state.people[person],
    site = places[place],
    w = p.work;
  const open = collectable(state, person);
  const intro = `${prefix(site.job ? tr(site.job) : t('Služby mesta', 'City services'))}<h2>${name(place)}</h2><p>${tr(site.text)}</p>`;
  if (place === 5)
    return (
      intro +
      (open.length
        ? open
            .map(
              (v) =>
                voucher(v) +
                large('cash:' + person + ':' + v.number, t('Vybrať výplatu', 'Collect pay'))
            )
            .join('')
        : p.wallet >= FEE && !p.ticket
          ? large('pick:7', t('Ísť do kina', 'Go to the cinema')) +
            btn('pick:6', t('Hlasovať na radnici', 'Vote at the town hall'), 'light wide')
          : '<p class="note">' +
            t(
              'Žiadne šeky na vyplatenie. Vyber si prácu na mape.',
              'No vouchers are waiting. Pick a job on the map.'
            ) +
            '</p>') +
      state.stubs
        .filter((v) => v.person === person && v.paid !== null)
        .reverse()
        .map((v) => row(time(v.paid) + ' · ' + name(v.place), '+' + coin(wage(v.mins).net)))
        .join('') +
      state.stubs
        .filter((v) => v.person === person && v.paid === null && !canCash(state, v))
        .map((v) => row(badge(v.number - 1) + ' · ' + name(v.place), t('Prepadol', 'Expired')))
        .join('')
    );
  if (place === 6) return intro + election(false);
  if (place === 7)
    return (
      intro +
      (p.ticket
        ? large('film', t('Prehrať film', 'Play film'))
        : large('buy', t('Kúpiť lístok', 'Buy ticket') + ' · ' + coin(FEE), p.wallet < FEE)) +
      (p.wallet < FEE && !p.ticket
        ? '<p>' +
          t('Najprv si zarob v práci alebo štúdiom.', 'Earn tokens at work or university first.') +
          '</p>'
        : '')
    );
  let locked = site.course && !p.course,
    late = state.minute > END - 30;
  let message = late
    ? t('Nové zmeny sú už zatvorené.', 'Shifts are closed for today.')
    : locked
      ? t('Najprv potrebuješ diplom.', 'A diploma is required.')
      : !free(state, place)
        ? t('Všetky miesta sú obsadené.', 'No seats left.')
        : null;
  return (
    intro +
    `<div class="facts">${row(t('Voľné miesta', 'Free places'), free(state, place) + ' / ' + state.limits[place])}${row(t('Za hodinu', 'Per hour'), coin(80))}${row(t('Najkratšia zmena', 'Shortest shift'), '30 min')}</div>
 ${w ? large('pick:' + w.place, t('Späť k mojej zmene', 'Return to my shift')) : locked ? large('pick:3', t('Pozrieť univerzitu', 'View university')) : large('apply:' + place, t('Vziať pracovnú kartu', 'Take a work card'), !!message)}
 ${message ? '<p class="note">' + message + '</p>' : ''}`
  );
}
function myWork() {
  const w = state.people[person].work;
  const placeTitle = name(w.place);
  if (w.start === null)
    return (
      prefix(t('Pracovná karta', 'Work card')) +
      '<h2>' +
      placeTitle +
      '</h2><p>' +
      t(
        'Miesto máš rezervované. Teraz si skús úlohu vedúceho. Na stanovišti potvrď nástup svojej karty.',
        'Your place is held. Switch to the station desk and confirm the start of your shift.'
      ) +
      '</p>' +
      large('desk:' + w.place, t('Prejsť na stanovište', 'Open station')) +
      btn('cancel:' + person, t('Vrátiť kartu', 'Return work card'), 'light wide')
    );
  const span = state.minute - w.start,
    ready = readyToSign(state, w),
    left = waitTime(state, w);
  let panel =
    prefix(tr(places[w.place].job) + ' · ' + time(w.start)) +
    '<h2>' +
    placeTitle +
    '</h2>' +
    row(t('Splnené úlohy', 'Tasks complete'), w.done + ' / 2') +
    meter(w.done, 2) +
    row(t('Odpracované', 'Time worked'), span + ' min');
  if (ready)
    return (
      panel +
      '<p class="note">' +
      t(
        'Výborne! Na stanovišti ti môžu vystaviť šek.',
        'Great work! Ask the station for your voucher.'
      ) +
      '</p>' +
      large('desk:' + w.place, t('Požiadať o šek', 'Request voucher'))
    );
  if (w.done === 1 && w.notice === null)
    return (
      panel +
      '<p>' +
      t(
        'Ohlás odchod 15 minút vopred. Počas čakania dokončíš druhú úlohu.',
        'Give 15 minutes’ notice. You can finish the next task while waiting.'
      ) +
      '</p>' +
      large('notice', t('Ohlásiť odchod', 'Give notice'))
    );
  if (w.notice !== null)
    panel += row(
      t('Odchod najskôr', 'Earliest finish'),
      time(Math.max(w.notice + 15, w.start + 30))
    );
  if (w.done < 2) {
    const q = places[w.place].tasks[w.done];
    return (
      panel +
      `<h3 class="question">${t(q[0], q[1])}</h3><div class="answers">${q
        .slice(2, 5)
        .map((a, i) => btn('answer:' + i, tr(a), 'wide'))
        .join(
          ''
        )}</div><small>${t('Správna odpoveď posunie čas celého mesta o 15 minút.', 'A correct answer advances city time by 15 minutes.')}</small>`
    );
  }
  if (w.notice === null) return panel + large('notice', t('Ohlásiť odchod', 'Give notice'));
  return (
    panel +
    '<p>' +
    t('Zostáva počkať', 'Time to wait') +
    ' ' +
    left +
    ' min</p>' +
    large('tick', t('Posunúť čas', 'Advance time'))
  );
}
function player() {
  const p = state.people[person],
    unpaid = collectable(state, person);
  return `<div class="cityGrid">
 <section class="mapPanel"><div class="mapHead"><div><h1>${t('Mesto detí', 'City of children')}</h1><p>${t('Čísla na mape ukazujú voľné miesta.', 'Numbers show free places.')}</p></div>
 ${btn('list', icon(list ? 'play' : 'menu') + t(list ? 'Mapa' : 'Zoznam', list ? 'Map' : 'List'), 'switch')}</div>
 ${list ? stationList() : map()}
 <div class="caption"><span>${t('Ukážková mapa', 'Illustrative map')}</span><span>${t('Otvorené', 'Open')} 08:00 – 14:30</span></div></section>
 <aside id="panel">${identity()}
 ${inCity(state, person) ? paySteps(state, person) : ''}
 ${unpaid.length && place !== 5 ? btn('pick:5', t('V banke čaká šek', 'Voucher waiting') + ' ' + coin(unpaid.reduce((n, v) => n + wage(v.mins).net, 0)), 'pay wide') : ''}
 <div class="bodyPanel">${!inCity(state, person) ? '<h2>' + t('Herná karta', 'Player pass') + '</h2><p>' + t('Táto karta práve nemá vstup do mesta. Skontroluj stav na Matrike.', 'No active day stamp for this player. Check the registry.') + '</p>' + large('profile:' + person, t('Zobraziť kartu', 'Open pass')) : p.work?.place === place ? myWork() : explore()}</div>
 <div class="passport">${prefix(t('Moje pečiatky', 'My stamps'))}<div>${places
   .slice(0, 5)
   .map(
     (p, i) =>
       `<button data-do="stamp:${i}" title="${name(i)}" aria-label="${name(i)} · ${state.stubs.some(v => v.person === person && v.place === i) ? t('pečiatka získaná', 'stamp earned') : t('bez pečiatky', 'no stamp')}"><span aria-hidden="true" style="--paper:${p.color}" class="${state.stubs.some((v) => v.person === person && v.place === i) ? 'stamp' : 'blank'}">${name(i)[0]}</span></button>`
   )
   .join('')}</div></div></aside></div>
 <div class="familyCallout"><div>${icon('gate')}<span><b>${t('Vyskúšaj vstup na štadión', 'Try a stadium check-in')}</b><small>${t('Priprav kartu ako rodič, načítaj QR a sleduj herný deň.', 'Prepare a parent pass, scan the QR code and follow the day.')}</small></span></div>${btn('tab:home', t('Rodinné karty', 'Family passes') + icon('arrow'), 'light')}</div>`;
}

function staff(id) {
  const w = state.people[id].work;
  const ready = readyToSign(state, w);
  const status =
    w.start === null
      ? t('Čaká na nástup', 'Waiting to start')
      : ready
        ? t('Hotovo', 'Complete')
        : time(w.start) +
          ' · ' +
          w.done +
          '/2 ' +
          t('úlohy', 'tasks') +
          (w.notice !== null
            ? ' · ' + t('odchod od ', 'finish from ') + time(Math.max(w.notice + 15, w.start + 30))
            : '');
  return `<div class="member">${avatar(id)}<div><b>${kid(id)} ${badge(id)}</b><small>${status}</small></div>
 <div class="controls">${w.start === null ? btn('start:' + id, icon('mark') + t('Potvrdiť nástup', 'Start shift'), 'primary') + btn('cancel:' + id, t('Uvoľniť', 'Release'), 'light') : ready ? btn('sign:' + id, t('Vystaviť šek', 'Sign voucher'), 'primary') : btn('return:' + id, t('K úlohám', 'Go to tasks') + icon('arrow'), 'light')}</div></div>`;
}
function station() {
  const bank = counter === 5;
  const jobs = workers(state, counter);
  const recent = state.stubs.filter((v) => bank || v.place === counter).reverse();
  const pending = recent.filter((v) => canCash(state, v));
  return `<div class="sectionHead"><div>${prefix(t('Vedúci stanovišťa', 'Station manager'))}<h1>${t('Pracovné karty', 'Work cards')}</h1></div>
 ${btn('tab:play', icon('back') + t('Do mesta', 'City'), 'light')}</div>
 <div class="ops"><nav class="selector" aria-label="${t('Stanovištia', 'Stations')}">${places
   .slice(0, 6)
   .map((p, i) =>
     btn(
       'station:' + i,
       '<i style="background:' +
         p.color +
         '"></i>' +
         name(i) +
         '<b>' +
         (i < 5
           ? workers(state, i).length + '/' + state.limits[i]
           : state.stubs.filter((v) => canCash(state, v)).length) +
         '</b>',
       '',
       false,
       'aria-pressed="' + (counter === i) + '"'
     )
   )
   .join('')}</nav>
 <div class="card queue">
 <div class="between"><h2>${name(counter)}</h2>${prefix(bank ? t('Výplaty', 'Payouts') : t('Obsadené', 'Occupied') + ' ' + jobs.length + ' / ' + state.limits[counter])}</div>
 <p>${bank ? t('Skontroluj vystavené šeky a vyplať odmenu na príslušnú kartu. Daň sa pripíše mestu.', 'Check each voucher and pay the corresponding card. The tax goes to the city.') : t('Potvrď nástup, nechaj hráča splniť dve úlohy a po odpracovaní zmeny vystav šek.', 'Confirm arrivals, help players complete two tasks and sign a voucher after the shift.')}</p>
 ${bank ? pending.map((v) => '<div class="bankItem">' + voucher(v) + large('cash:' + v.person + ':' + v.number, t('Vyplatiť', 'Pay') + ' · ' + kid(v.person)) + '</div>').join('') || '<p class="note">' + t('Na vyplatenie nečaká žiadny šek.', 'No vouchers awaiting payment.') + '</p>' : (jobs.map(staff).join('') || '<p class="note">' + t('Zatiaľ nikto nečaká. V meste si vyber prácu.', 'No arrivals yet. Pick a job in the city.') + '</p>') + btn('visit:' + counter, t('Otvoriť ponuku', 'View job') + icon('arrow'), 'light')}
 ${recent.length ? '<h3>' + t('Kniha šekov', 'Vouchers') + '</h3>' + recent.map((v) => row(badge(v.number - 1) + ' · ' + kid(v.person) + ' · ' + name(v.place), v.paid === null ? (canCash(state, v) ? t('Do ', 'Until ') + time(deadline(v)) : t('Prepadol', 'Expired')) : time(v.paid) + ' · ' + coin(wage(v.mins).net))).join('') : ''}</div></div>`;
}
const labels = {
  ...portalLabels,
  apply: ['Pracovná karta', 'Work card'],
  cancel: ['Vrátenie karty', 'Card returned'],
  start: ['Nástup', 'Shift started'],
  answer: ['Úloha splnená', 'Task complete'],
  notice: ['Ohlásenie odchodu', 'Notice'],
  tick: ['Posun času', 'Time advanced'],
  sign: ['Vydanie šeku', 'Voucher issued'],
  cash: ['Výplata', 'Payment'],
  buy: ['Lístok do kina', 'Cinema ticket'],
  vote: ['Hlasovanie', 'Vote'],
  fund: ['Schválenie projektu', 'Project approved'],
  limit: ['Kapacita', 'Capacity'],
};
function eventFields(e) {
  const actor = ['tick', 'fund', 'limit'].includes(e.op) ? tabs.city : kid(e.id);
  const details = mealOps.includes(e.op)
    ? describe(state, e)
    : e.site !== null
      ? name(e.site)
      : e.op === 'limit'
        ? name(e.id) + ' · ' + e.arg
        : e.op === 'fund'
          ? tr(projects[e.id])
          : e.op === 'cash'
            ? badge(e.arg - 1)
            : '';
  return [time(e.at), actor, tr(labels[e.op]), details];
}

function nextActions() {
  const queue = deskQueue(state);
  const tasks = {
    bank: t('Vyplatiť šek', 'Pay voucher'),
    pickup: t('Dohodnutý odchod', 'Planned checkout'),
    entry: t('Skontrolovať vstup', 'Check admission'),
    start: t('Potvrdiť nástup', 'Start shift'),
    sign: t('Vystaviť šek', 'Issue voucher'),
    meal: t('Vydať jedlo', 'Serve meal'),
    work: t('Dokončiť úlohy', 'Finish tasks'),
  };
  return '<section class="nextActions"><h2 tabindex="-1">' +
    t('Na vybavenie', 'Waiting for help') + ' · ' + queue.length + '</h2>' +
    (queue.length ? queue.map(({ kind, id, by, amount, tickets }) => {
      const job = state.people[id].work;
      const where = kind === 'bank' ? name(5) + ' · ' + amount + ' T'
        : kind === 'meal' ? tabs.food + ' · ' + tickets.map(n => 'J' + String(n).padStart(3, '0')).join(', ')
        : kind === 'entry' || kind === 'pickup' ? tabs.gate : name(job.place);
      const timeLabel = by === null ? '—' :
        (kind === 'bank' || kind === 'start' ? t('do ', 'by ') : '') + time(by);
      const urgent = by !== null && by <= state.minute + 15;
      return btn('task:' + id + ':' + kind,
        '<time>' + timeLabel + '</time><b>' + kid(id) + ' ' + badge(id) +
        '</b><span>' + tasks[kind] + '</span><small>' + where + '</small>' + icon('arrow'),
        urgent ? 'urgent' : '');
    }).join('') : '<p>' + t('Teraz nikto nečaká.', 'No one is waiting.') + '</p>') +
    '</section>';
}
function showTask(id, kind) {
  // A phone can update an entry during a refresh. Never jump by list index.
  if (!deskQueue(state).some(row => row.id === id && row.kind === kind)) return;
  returnTask = 'task:' + id + ':' + kind;
  let selector;
  if (kind === 'work') {
    changePerson(id);
    selector = '#panel .bodyPanel';
  } else if (['start', 'sign', 'bank'].includes(kind)) {
    counter = kind === 'bank' ? 5 : state.people[id].work.place;
    tab = 'desk';
    selector = kind === 'bank' ? '[data-do^="cash:' + id + ':"]'
      : '[data-do="' + kind + ':' + id + '"]';
  } else {
    tab = kind === 'meal' ? 'food' : 'gate';
    openCounter(tab);
    selector = kind === 'meal' ? '[data-do^="serveMeal:' + id + ':"]'
      : '[data-player="' + id + '"]';
  }
  render();
  const target = one(selector);
  if (target) {
    if (!target.matches('button')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center' });
  }
}
function management() {
  const cash = totals(state);
  const used = state.people.filter((p) => p.work).length;
  const cap = state.limits.reduce((a, b) => a + b, 0);
  const issues = state.people.filter((p) => p.work?.start === null).length;
  return `<div class="sectionHead"><div>${prefix(t('Organizátor', 'Organiser') + ' · ' + time(state.minute))}<h1>${t('Herný deň', 'City dashboard')}</h1></div><div class="controls"><a class="openWall" href="?display=1&amp;lang=${sk ? 'sk' : 'en'}" target="_blank" rel="noopener">${t('Tabuľa na premietanie', 'Projector board')} ↗</a>${btn('passes', t('Tlačiť karty', 'Print passes'), 'light')}${btn('ledger', icon('download') + t('Výplaty CSV', 'Pay CSV'), 'light')}${btn('print', t('Tlačiť', 'Print'), 'light')}</div></div>
 <div class="stats">${num(used + ' / ' + cap, t('Obsadené miesta', 'Occupied places'))}${num(issues, t('Čaká na nástup', 'Waiting to start'))}${num(coin(cash.owed), t('Na vyplatenie', 'Awaiting payment'))}${num(coin(cash.funds), t('Pokladnica mesta', 'City treasury'))}</div>
 ${serviceLine(state)}
 ${nextActions()}
 <div class="dash"><section class="card"><h2>${t('Stanovištia', 'Stations')}</h2><p>${t('Zmeň počet miest alebo otvor stanovište cez jeho názov.', 'Adjust capacity or select a station to open its desk.')}</p>
 ${places
   .slice(0, 5)
   .map((p, i) => {
     const n = state.limits[i],
       count = workers(state, i).length;
     return `<div class="limit">${btn('desk:' + i, '<i style="background:' + p.color + '"></i>' + name(i), 'textBtn')}<div>${meter(count, n)}</div><b>${count}/${n}</b>
 ${btn('limit:' + i + ':' + (n - 1), '−', 'step', n <= count, 'aria-label="' + name(i) + ' −1"')}${btn('limit:' + i + ':' + (n + 1), '+', 'step', n === 6, 'aria-label="' + name(i) + ' +1"')}</div>`;
   })
   .join('')}
 ${btn('desk:5', t('Prejsť do banky', 'Open bank') + icon('arrow'), 'light')}</section>
 <section class="card"><h2>${t('Pokladnica', 'Treasury')}</h2>
 ${row(t('Mzdy pred zdanením', 'Gross pay'), coin(cash.earned))}${row(t('Vyplatené na karty', 'Net pay'), coin(cash.earned - cash.tax))}${row(t('Vyzbieraná daň', 'Tax collected'), coin(cash.tax))}${row(t('Vstupné do kina', 'Ticket sales'), coin(cash.sales))}${row(t('Výdaj jedla', 'Meal sales'), coin(mealTotals(state).sales))}${row(t('Mestský projekt', 'City project'), '−' + coin(cash.grant))}<hr>${row(t('Zostatok', 'Balance'), coin(cash.funds))}</section>
 <section class="card"><h2>${t('Mestské hlasovanie', 'City vote')}</h2>
 <p>${t('Môžeš podporiť jeden z víťazných návrhov za 20 trniek. Výsledok uvidíš na mape.', 'Use 20 tokens to fund one leading proposal. The result appears on the map.')}</p>${election(true)}</section>
 <section class="card"><div class="between"><h2>${t('Denník', 'Activity log')}</h2>${btn('export', icon('download') + ' CSV', 'light')}</div>
 <ol class="timeline" tabindex="0">${state.events
   .slice()
   .reverse()
   .map((e) => {
     const [when, actor, verb, info] = eventFields(e);
     return (
       '<li><time>' +
       when +
       '</time><div><b>' +
       actor +
       '</b> · ' +
       verb +
       (info ? '<small>' + info + '</small>' : '') +
       '</div></li>'
     );
   })
   .join('')}</ol></section></div>`;
}

function wall() {
  const open = state.minute <= END - 30;
  root.innerHTML = `<article class="wall">
 <div class="sectionHead"><div class="brand">${fruit()}<div><b>Trnky</b><span>miniTrnava</span></div></div>
 <div class="clock">${icon('clock')} <b>${time(state.minute)}</b></div></div>
 <h1>${open ? t('Kde je voľné miesto?', 'Where can I work?') : t('Nové zmeny sú uzavreté', 'Shifts have closed')}</h1>
 <div class="board">${places
   .slice(0, 5)
   .map((p, i) => {
     const n = open ? free(state, i) : 0;
     return `<div class="boardLine" style="--job:${p.color}"><b>${name(i)}</b>
 <span>${i === 1 ? t('Treba diplom', 'Diploma needed') : tr(p.job)}</span>
 <div class="dots">${Array.from({ length: state.limits[i] }, (_, j) => '<i class="' + (j < n ? 'lit' : '') + '"></i>').join('')}</div>
 <strong>${n ? '+' + n : open ? t('Plno', 'Full') : t('Zatvorené', 'Closed')}</strong></div>`;
   })
   .join('')}</div>
 <p>${t('V banke čaká na výplatu', 'Pending bank vouchers')} · <b>${state.stubs.filter((v) => canCash(state, v)).length}</b></p>
 <footer><span>${t('Neoficiálna herná tabuľa. Spoločný stav v oknách tohto prehliadača.', 'Unofficial game board shared across tabs in this browser.')}</span>
 <div>${btn('refresh', t('Obnoviť', 'Refresh'), 'textBtn')}<a href="?lang=${sk ? 'sk' : 'en'}">${t('Mesto', 'City')}</a></div></footer>
 </article>`;
}
function passes() {
  const sheet = document.createElement('article');
  sheet.className = 'pageOfCards';
  sheet.innerHTML = cards
    .map(
      (v, id) => `<section class="cut">
 <div class="member">${avatar(id)}<div><b>${kid(id)} ${badge(id)}</b><small>Trnky · miniTrnava</small></div>${fruit()}</div>
 <p>${t('Vyber si prácu. Daj o odchode vedieť 15 minút vopred.', 'Choose a job. Give 15 minutes’ notice before you finish.')}</p>
 <div class="paperStamps">${places
   .slice(0, 5)
   .map(
     (p, k) => '<div><i style="border-color:' + p.color + '"></i><span>' + name(k) + '</span></div>'
   )
   .join('')}</div>
 <div class="paperFields">${[t('Nástup', 'Start'), t('Odchod', 'Finish'), t('Výplata', 'Net pay')].map((x) => '<span>' + x + '</span>').join('')}</div>
 <small>${t('Neoficiálna hra · 30 min = 30 T po zdanení', 'Unofficial game · 30 min = 30 T after tax')}</small>
 </section>`
    )
    .join('');
  one('.pageOfCards')?.remove();
  document.body.appendChild(sheet);
  document.body.classList.add('printed');
  addEventListener(
    'afterprint',
    () => {
      document.body.classList.remove('printed');
      sheet.remove();
    },
    { once: true }
  );
  window.print();
}
function render() {
  if (new URLSearchParams(location.search).get('display') === '1') {
    wall();
    return;
  }
  const old = document.activeElement,
    key = old?.getAttribute('data-do');
  root.innerHTML =
    header() +
    (returnTask && tab !== 'city' ? btn('backQueue', icon('back') +
      t('Späť k čakajúcim', 'Back to queue'), 'backQueue') : '') +
    (tab === 'play'
      ? player()
      : tab === 'desk'
        ? station()
        : tab === 'city'
          ? management()
          : portal(tab, state, person, identity())) +
    `<footer><span>${t('Neoficiálny model miniTrnavy. Všetky karty a zmeny sú vymyslené.', 'Independent miniTrnava model. All cards and shifts are fictional.')}</span>
 <div>${btn('rules', t('Pravidlá', 'Rules'), 'textBtn')}${tab === 'gate' || tab === 'home' ? '' : btn('refresh', t('Obnoviť', 'Refresh'), 'textBtn')}${btn('reset', t('Nový deň', 'New day'), 'textBtn')}</div></footer>`;
  if (key)
    all('[data-do]')
      .find((el) => el.dataset.do === key && !el.disabled)
      ?.focus({ preventScroll: true });
  if (old?.id && ['person', 'household', 'meeting', 'pickup', 'familySwitch'].includes(old.id))
    document.getElementById(old.id)?.focus({ preventScroll: true });
  updateClock();
}
// The portfolio expands an embedded document to content height. Centre a
// native modal in the *visible* slice, including when its frame is taller
// than the window. An opaque cross-origin frame simply uses native layout.
function fitDialog(d) {
  const frame = window.frameElement;
  if (!frame || !frame.isConnected) return;
  const sync = () => {
    const height = parent.innerHeight;
    const frameY = frame.getBoundingClientRect().top;
    const start = Math.max(0, -frameY),
      end = Math.min(innerHeight, height - frameY);
    const visible = end - start;
    if (visible < 210) return;
    d.style.maxHeight = Math.min(740, visible - 24) + 'px';
    d.style.margin = '0 auto';
    d.style.bottom = 'auto';
    d.style.top = start + Math.max(12, (visible - d.getBoundingClientRect().height) / 2) + 'px';
  };
  sync();
  parent.addEventListener('scroll', sync, { passive: true });
  parent.addEventListener('resize', sync);
  d.addEventListener(
    'close',
    () => {
      parent.removeEventListener('scroll', sync);
      parent.removeEventListener('resize', sync);
    },
    { once: true }
  );
}
function modal(html) {
  const d = document.createElement('dialog');
  d.innerHTML =
    html + '<div class="end">' + btn('close', t('Zavrieť', 'Close'), 'light') + '</div>';
  d.setAttribute('aria-labelledby', 'dialogTitle');
  document.body.appendChild(d);
  d.showModal();
  fitDialog(d);
  d.addEventListener('close', () => {
    showFilm = false;
    d.remove();
  });
}
function rules() {
  modal(`<h2 id="dialogTitle">${t('Jeden deň v meste', 'A day in the city')}</h2>
 <p>${t('V časti Rodič vytvor vstupnú kartu. Na druhom zariadení ju načítaj fotoaparátom, alebo potvrď príchod na Matrike. Po práci si môžeš za trnky rezervovať občerstvenie. Výdaj potvrdí obsluha v jedálni.', 'Create an entry pass under Parent. Scan it on a second device or check in at the registry. After a shift, reserve refreshments with tokens. The canteen confirms pickup.')}</p>
 <ol class="guide"><li>${t('Vyber si zvieraciu kartu a prácu. Prepni sa na stanovište, kde potvrdíš nástup.', 'Choose an animal card and a job. Open the station and confirm your start.')}</li>
 <li>${t('Vyrieš dve úlohy. Zmena trvá aspoň 30 minút. Odchod hlásiš 15 minút vopred. Odpovede a tlačidlo +15 posúvajú všetky hodiny naraz.', 'Solve two tasks, work for at least 30 minutes and give 15 minutes’ notice. Correct answers and +15 advance the whole city clock.')}</li>
 <li>${t('Na stanovišti dostaneš šek. Do 30 minút si ho v banke vymeň za trnky. Z hodinovej mzdy 80 trniek dostane mesto 25 % na spoločný projekt.', 'Get a voucher at the station and cash it at the bank within 30 minutes. 25% of the 80 tokens per hour goes to the city.')}</li>
 <li>${t('V kine si kúp lístok. Na radnici hlasuj. Organizátor môže podporiť víťazný projekt.', 'Buy a cinema ticket and vote at the town hall. The organiser can fund a winning project.')}</li></ol>
 <p>${t('Ide o samostatnú ukážku. Úlohy, prevádzky, ceny a hlasovanie sú herné príklady. Začíname o 08:30 s rozbehnutými zmenami.', 'Independent demo. Activities, venues, prices and voting are illustrative. Start at 08:30 with shifts already in progress.')}</p>
 <p>${t('Jedna hra na prehliadač. Stav na serveri vyprší 24 hodín po poslednej zmene. V prehliadači zostáva náhodný kľúč.', 'One game per browser. The server state expires 24 hours after the last change. A random key is stored in this browser.')}</p>
 <p>${t('Tento nezávislý návrh nie je súčasťou portálu SmartLabu. QR prístup, vzor preukazu a jedáleň sú ukážkové rozšírenia. Na podujatie tu nikoho neprihlásiš.', 'This independent proposal is separate from the SmartLab portal. QR entry, sample documents and the canteen are illustrative additions. Registration here is fictional.')}</p>
 <p><a href="https://smartlab.fpvucm.sk/projekty/portl-minitrnava" target="_blank" rel="noopener">SmartLab UCM &amp; Trnava ↗</a></p>
 <a href="https://www.trnava.sk/stranka/minitrnava" target="_blank" rel="noopener noreferrer">${t('Podujatie a pravidlá mesta Trnava', 'Official event and rules')}</a>`);
}
function film() {
  if (showFilm || !state.people[person].ticket) return;
  showFilm = true;
  const frames = [
    [14, 23, t('O ôsmej sa otvorilo prvé okno.', 'At eight, the first window opened.')],
    [82, 53, t('Z pekárne sa niesla vôňa čerstvého chleba.', 'The bakery smelled of fresh bread.')],
    [
      69,
      65,
      t('Posledný bochník cestoval cez celé mesto.', 'The last loaf made its way across town.'),
    ],
    [
      46,
      31,
      t('Na námestí sa oň podelili šiesti kamaráti.', 'Six friends shared it in the square.'),
    ],
  ];
  modal(`<h2 id="dialogTitle">${t('Posledný bochník', 'The last loaf')}</h2>
 <div class="film">${frames
   .map(
     ([x, y, title], i) =>
       '<section style="--x:' +
       x +
       '%;--y:' +
       y +
       '%;--time:' +
       i * 3 +
       's"><div>' +
       landscape(state.funded)
         .replaceAll('id="tree', 'id="f' + i + 'tree')
         .replaceAll('#tree', '#f' + i + 'tree') +
       '</div><p>' +
       title +
       '</p></section>'
   )
   .join(
     ''
   )}<div class="endframe">${cards.map((v, i) => avatar(i)).join('')}<b>${t('Koniec', 'The end')}</b></div></div>`);
}

const errors = {
  ...portalErrors,
  wrong: ['Skús inú odpoveď. Čas sa neposunul.', 'Try another answer. The clock has not advanced.'],
  capacity: ['Počet voľných miest sa zmenil.', 'The number of places has changed.'],
  conflict: [
    'Mesto sa zmenilo v inom okne. Skontroluj nový stav.',
    'Another tab changed the city. Review the refreshed state.',
  ],
  early: ['Najprv dokonči zmenu.', 'Finish the shift first.'],
  voucher: ['Tento šek už nemožno vyplatiť.', 'This voucher cannot be redeemed again.'],
  closed: [
    'Herný deň sa končí. V banke si ešte môžeš vybrať výplatu.',
    'The day has ended. The bank is still open.',
  ],
  offline: [
    'Mesto sa nepodarilo načítať. Skontroluj pripojenie a obnov stav.',
    'Unable to reach the city. Check your connection and refresh.',
  ],
  busy: ['Server je plný. Skús to neskôr.', 'The server is busy. Please try again later.'],
  full: ['Denník je plný. Spusť nový deň.', 'Log full. Start a new day.'],
  invalid: [
    'Tento krok sa nepodaril. Skontroluj stav hry.',
    'Please check the game state and try again.',
  ],
};
const api = desk(
  (s, n) => {
    const expired =
      state?.stubs.filter((v) => canCash(state, v) && s.minute > deadline(v)).length || 0;
    state = s;
    revision = n;
    render();
    if (expired)
      notify(
        t('Počet šekov, ktorým vypršala platnosť', 'Vouchers that just expired') + ' · ' + expired
      );
  },
  (key) => {
    const message = tr(errors[key] || errors.invalid);
    if (!state)
      root.innerHTML =
        '<div class="card"><h2>Trnky</h2><p>' +
        message +
        '</p>' +
        btn('refresh', t('Skúsiť znova', 'Try again'), 'primary') +
        '</div>';
    else notify(message);
  }
);
function changePerson(id) {
  person = id;
  place = state.people[id].work?.place ?? (collectable(state, id).length ? 5 : place);
  tab = 'play';
}
function reveal() {
  const panel = one('#panel');
  if (panel && matchMedia('(max-width:760px)').matches) panel.scrollIntoView({ block: 'nearest' });
}
root.addEventListener('change', (e) => {
  if (changePortalInput(e.target, state)) {
    render();
    return;
  }
  if (e.target.id !== 'person') return;
  if (tab === 'food') {
    person = Number(e.target.value);
    place = 0;
    render();
    return;
  }
  changePerson(Number(e.target.value));
  render();
});
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button[data-do]');
  if (!el || el.disabled) return;
  const [op, ...rest] = el.dataset.do.split(':');
  const [a, b] = rest.map(Number);
  if (op === 'close') {
    el.closest('dialog').close();
    return;
  }
  if (op === 'refresh') {
    if (await api.request()) notify(t('Stav je aktuálny.', 'Up to date.'));
    return;
  }
  if (!state || api.busy) return;
  if (portalOps.has(op)) {
    await portalClick(
      el,
      state,
      api,
      modal,
      (dest, id, focusTop = false) => {
        if (id != null) {
          person = id;
          place = state.people[id].work?.place ?? (collectable(state, id).length ? 5 : 0);
        }
        tab = dest;
        render();
        if (focusTop) one('header')?.scrollIntoView({ block: 'start' });
      },
      tab
    );
    return;
  }
  switch (op) {
    case 'statement':
      modal('<h2 id="dialogTitle">' + kid(person) + ' ' + badge(person) + '</h2>' +
        ledgerPanel(state, person));
      return;
    case 'task':
      showTask(a, rest[1]);
      return;
    case 'backQueue': {
      const key = returnTask;
      tab = 'city';
      returnTask = null;
      render();
      const target = one('[data-do="' + key + '"]') ?? one('.nextActions h2');
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
      return;
    }
    case 'rules':
      rules();
      return;
    case 'reset':
      modal(
        '<h2 id="dialogTitle">' +
          t('Začať nový deň?', 'Start a new day?') +
          '</h2><p>' +
          t(
            'V tomto okne začneš s novou hrou. K pôvodnému dňu sa tu už nevrátiš.',
            'A new game will begin in this tab. The previous day will no longer be accessible here.'
          ) +
          '</p>' +
          btn('fresh', t('Začať odznova', 'Start again'), 'primary')
      );
      return;
    case 'fresh':
      el.closest('dialog').close();
      clearPortal();
      returnTask = null;
      if (!(await api.fresh())) return;
      tab = 'play';
      place = person = counter = 0;
      list = false;
      break;
    case 'export':
      csv('trnky-log.csv', [
        [t('Čas', 'Time'), t('Karta', 'Card'), t('Udalosť', 'Event'), t('Detail', 'Details')],
        ...state.events.map(eventFields),
      ]);
      return;
    case 'ledger':
      csv('trnky-pay.csv', [
        [
          t('Šek', 'Voucher'),
          t('Karta', 'Card'),
          t('Prevádzka', 'Station'),
          t('Od', 'Start'),
          t('Minúty', 'Minutes'),
          t('Mzda', 'Gross'),
          t('Daň', 'Tax'),
          t('Čistá mzda', 'Net'),
          t('Vyplatené', 'Paid'),
        ],
        ...state.stubs.map((v) => [
          v.number,
          kid(v.person),
          name(v.place),
          time(v.start),
          v.mins,
          ...Object.values(wage(v.mins)),
          v.paid === null
            ? canCash(state, v)
              ? t('Čaká', 'Waiting')
              : t('Prepadol', 'Expired')
            : time(v.paid),
        ]),
      ]);
      return;
    case 'passes':
      passes();
      return;
    case 'print':
      window.print();
      return;
    case 'tab':
      if (!Object.hasOwn(tabs, rest[0])) return;
      tab = rest[0];
      returnTask = null;
      tabChanged(tab);
      if (tab === 'desk') counter = state.people[person].work?.place ?? (place <= 5 ? place : 0);
      break;
    case 'desk':
    case 'station':
      counter = a;
      tab = 'desk';
      break;
    case 'return':
      changePerson(a);
      break;
    case 'visit':
      tab = 'play';
      place = a;
      break;
    case 'stamp':
    case 'pick':
      place = a;
      break;
    case 'list':
      list = !list;
      break;
    case 'film':
      film();
      return;
    case 'apply':
      if (await api.send(op, person, a))
        notify(
          t(
            'Miesto je tvoje. Potvrď nástup na stanovišti.',
            'Place reserved. Confirm your start at the station.'
          )
        );
      return;
    case 'start':
      if (!(await api.send(op, a))) return;
      changePerson(a);
      break;
    case 'sign':
      if (!(await api.send(op, a))) return;
      changePerson(a);
      place = 5;
      break;
    case 'cash':
      if (await api.send(op, a, b))
        notify(kid(a) + ' · +' + wage(state.stubs[b - 1].mins).net + ' T');
      return;
    case 'fund':
      if (!(await api.send(op, a))) return;
      tab = 'play';
      place = 6;
      list = false;
      notify(tr(projects[a]) + ' ✓');
      break;
    case 'buy':
      if (await api.send(op, person)) film();
      return;
    case 'vote':
    case 'answer':
      await api.send(op, person, a);
      return;
    case 'notice':
      await api.send(op, person);
      return;
    case 'cancel':
      await api.send(op, a);
      return;
    case 'tick':
      await api.send(op);
      return;
    case 'limit':
      await api.send(op, a, b);
      return;
    default:
      return;
  }
  render();
  if (['pick', 'stamp', 'return', 'start', 'visit', 'sign'].includes(op)) reveal();
});
await api.request();
ready();
setInterval(() => {
  if (document.hidden) return;
  updateClock();
}, 1000);
setInterval(() => {
  if (document.hidden || api.busy || one('dialog[open]')) return;
  if (state?.visits?.some((v) => v && v.left === null && (v.paired || v.code))) api.request();
}, 6000);
