import { one, ready, t, sk, notify } from './client.js';
import {
  cards,
  places,
  time,
  pickups,
  meeting,
  readyToSign,
  END,
  pending,
  wage,
  deadline,
  waiting,
} from './data.js';
import { fruit, avatar } from './art.js';
import { menu, foodPrompt, portalErrors, activity, ledgerPanel, paySteps } from './family.js';
const root = one('#app');
root.className = 'mobilePass';
const tr = (a) => a[sk ? 0 : 1],
  name = (k) => places[k][sk ? 'sk' : 'en'];
const pass = (id) => '#' + String(id + 1).padStart(2, '0');
const B = (key, label, cl = 'primary', disabled = false, extra = '') =>
  '<button type="button" class="' +
  cl +
  '" data-do="' +
  key +
  '" ' +
  (disabled ? 'disabled ' : '') +
  extra +
  '>' +
  label +
  '</button>';
const token = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
const valid = (x) => /^[a-f0-9]{32}$/.test(x || '');
const read = (k) => {
  try {
    return sessionStorage.getItem('trnky-player-' + k);
  } catch {
    return null;
  }
};
const save = (k, v) => {
  try {
    sessionStorage.setItem('trnky-player-' + k, v);
  } catch {}
};
let uri = new URL(location.href);
const hash = new URLSearchParams(uri.hash.substring(1));
let invite = hash.get('trnky');
let ref = uri.searchParams.get('ref');
if (uri.hash) {
  ref = token();
  uri.hash = '';
  uri.searchParams.set('ref', ref);
  history.replaceState(null, '', uri.pathname + uri.search);
}
let device = invite ? token() : valid(ref) ? read(ref) : null;
let data = null,
  revision = 0,
  busy = false,
  tab = 'work',
  failed = false;
const word = (k) =>
  tr(
    portalErrors[k] || [
      t('Nepodarilo sa uložiť zmenu. Skús to znova.', 'Could not save your change. Try again.'),
      'Please try again.',
    ]
  );
const bar = () =>
  '<div class="passBrand"><div>' +
  fruit() +
  '<b>Trnky</b></div><span>miniTrnava · ' +
  t('ukážka', 'demo') +
  '</span></div>';
const foot = () =>
  '<footer>' +
  t(
    'Herná ukážka. Vstup na reálne podujatie týmto nezískaš.',
    'Simulation only. This is not admission to the actual event.'
  ) +
  '</footer>';
function unavailable(reason) {
  const retry = reason === 'offline';
  root.innerHTML =
    bar() +
    '<section class="servicePanel solo"><h1>' +
    t(retry ? 'Bez spojenia' : 'Karta nie je pripojená', retry ? 'Offline' : 'Card not connected') +
    '</h1><p>' +
    word(reason) +
    '</p>' +
    (retry ? B('refresh', t('Skúsiť znova', 'Try again')) : '') +
    '</section>' +
    foot();
}
function checkin() {
  const id = data.id;
  root.innerHTML =
    bar() +
    '<section class="servicePanel solo"><div class="entryArt">' +
    avatar(id) +
    '</div><span class="smallcap">' +
    t('Vstup na štadión', 'Stadium entrance') +
    ' · ' +
    pass(id) +
    '</span><h1>' +
    tr(cards[id]) +
    '</h1><p>' +
    t(
      'Hra sa otvorí v tomto okne. Rodič uvidí tvoj príchod, herné aktivity a odchod.',
      'This player pass will be linked to this browser tab. Your demo parent will see arrival, game activity and exit.'
    ) +
    '</p>' +
    B('enter', t('Vstúpiť do mesta', 'Enter the city'), 'primary wide') +
    '<small>' +
    t(
      'QR platí iba raz. Vstup potvrdíš stlačením tlačidla.',
      'The QR code is single-use. Press the button to confirm entry.'
    ) +
    '</small></section>' +
    foot();
}
function work(s) {
  const w = s.me.work;
  const open = s.stubs.filter((v) => pending(s, v));
  if (!w) {
    const cash = open
      .map(
        (v) =>
          '<div class="bankSlip"><span class="smallcap">' +
          t('Banka', 'Bank') +
          ' · ' +
          t('platí do', 'valid until') +
          ' ' +
          time(deadline(v)) +
          '</span><h2>' +
          name(v.place) +
          '</h2>' +
          B(
            'cash:' + v.number,
            t('Vybrať', 'Collect') + ' ' + wage(v.mins).net + ' T',
            'primary wide'
          ) +
          '</div>'
      )
      .join('');
    const status =
      s.minute > END - 30
        ? t('Pracovné zmeny na dnes skončili.', 'No more shifts today.')
        : t('Vyber si stanovište a vyrieš dve úlohy.', 'Pick a station and solve two tasks.');
    return (
      cash +
      '<div class="servicePanel"><h2>' +
      t('Kde chceš pracovať?', 'Choose a job') +
      '</h2><p>' +
      status +
      '</p><div class="workPlaces">' +
      places
        .slice(0, 5)
        .map((p, i) => {
          const locked = p.course && !s.me.course;
          const detail = locked
            ? t('Najprv absolvuj univerzitu', 'Finish university first')
            : s.minute > END - 30
              ? t('Zatvorené', 'Closed')
              : s.spaces[i] === 0
                ? t('Plno', 'Full')
                : t('Voľné miesta', 'Free places') + ' · ' + s.spaces[i];
          return B(
            'apply:' + i,
            '<i style="background:' +
              p.color +
              '"></i><span>' +
              name(i) +
              '<small>' +
              tr(p.job) +
              '</small></span><b>' +
              detail +
              '</b>',
            '',
            s.minute > END - 30 || locked || s.spaces[i] === 0
          );
        })
        .join('') +
      '</div></div>'
    );
  }
  const head =
    '<span class="smallcap">' + tr(places[w.place].job) + '</span><h2>' + name(w.place) + '</h2>';
  if (w.start === null)
    return (
      '<div class="servicePanel">' +
      head +
      '<p>' +
      t(
        'Na stanovišti máš miesto. Za polhodinu práce získaš po zdanení 30 trniek.',
        'A spot is yours. Half an hour earns 30 tokens after tax.'
      ) +
      '</p>' +
      B('start', t('Začať zmenu', 'Start shift'), 'primary wide') +
      B('cancel', t('Vrátiť kartu', 'Return card'), 'light wide') +
      '</div>'
    );
  const elapsed = s.minute - w.start;
  let body =
    head +
    '<p>' +
    t('Odpracované minúty', 'Minutes worked') +
    ' · ' + elapsed + ' / 30</p><div class="meter"><div style="width:' +
    Math.min(100, (elapsed / 30) * 100) +
    '%"></div></div>';
  if (readyToSign(s, w))
    body +=
      '<p>' +
      t(
        'Výborne, vyzdvihni si šek a choď do banky.',
        'Well done. Collect a pay voucher and visit the bank.'
      ) +
      '</p>' +
      B('sign', t('Vziať šek', 'Get pay voucher'), 'primary wide');
  else if (w.done >= 1 && w.notice === null)
    body +=
      '<p>' +
      t(
        'Ohlás odchod 15 minút vopred. Dovtedy ešte dokončíš prácu.',
        'Give 15 minutes’ notice before finishing. You can finish your task while waiting.'
      ) +
      '</p>' +
      B('notice', t('Ohlásiť odchod', 'Give notice'), 'primary wide');
  else if (w.done < 2) {
    const q = places[w.place].tasks[w.done];
    body +=
      '<h3 class="question">' +
      t(q[0], q[1]) +
      '</h3><div class="answers">' +
      q
        .slice(2, 5)
        .map((a, i) => B('answer:' + i, tr(a), 'wide'))
        .join('') +
      '</div><small>' +
      t(
        'Správna odpoveď posunie herný čas o 15 minút.',
        'A correct answer advances city time by 15 minutes.'
      ) +
      '</small>';
  } else
    body +=
      '<p>' +
      t('Počkaj, kým organizátor posunie hodiny.', 'Wait for the organiser to advance the clock.') +
      '</p>';
  return '<div class="servicePanel">' + body + '</div>';
}
function render() {
  if (!data) return;
  if (invite) return checkin();
  const s = data,
    id = s.id;
  const badge =
    '<div class="myTicket">' +
    avatar(id) +
    '<div><small>' +
    pass(id) +
    ' · ' +
    time(s.minute) +
    '</small><h1>' +
    tr(cards[id]) +
    '</h1></div><strong>' +
    s.me.wallet +
    ' T</strong></div>';
  const buttons = [
    ['work', t('Práca', 'Work')],
    ['meal', t('Jedáleň', 'Canteen')],
    ['history', t('Môj deň', 'My day')],
  ];
  const links =
    '<nav class="subTabs">' +
    buttons
      .map(([k, v]) => B('tab:' + k, v, '', false, 'aria-pressed="' + (k === tab) + '"'))
      .join('') +
    '</nav>';
  const queue = s.orders.filter(waiting);
  const collection = queue.length
    ? '<div class="showTicket"><b>' +
      t('Na výdaj', 'For pickup') +
      '</b><strong>' +
      queue.map((o) => 'J' + String(o.number).padStart(3, '0')).join(' · ') +
      '</strong></div>'
    : '';
  const meals =
    collection +
    '<p>' +
    t(
      s.me.work
        ? 'Najprv dokonči prácu.'
        : 'Každú položku môžeš vybrať raz. Pri výdaji ukáž číslo.',
      s.me.work
        ? 'Finish your shift first.'
        : 'Choose each item once. Show your ticket number at pickup.'
    ) +
    '</p>' +
    menu({ ...s, people: { [id]: s.me } }, id, !s.me.work && s.minute < END);
  const progress =
    '<section class="servicePanel"><h2>' +
    t('Môj deň', 'My day') +
    '</h2><p>' +
    t('Stretnutie', 'Meet at') +
    ' · ' +
    tr(meeting[s.meeting]) +
    ' · ' +
    time(pickups[s.pickup]) +
    '</p>' +
    ledgerPanel(s, id) +
    activity(s, id) +
    '</section>';
  const old = document.activeElement?.dataset.do;
  root.innerHTML =
    bar() +
    badge +
    links +
    (tab === 'work' ? paySteps(s, id) + work(s) : tab === 'meal' ? meals : progress) +
    '<div class="phoneEnd"><span>' +
    t('Denná pečiatka ✓', 'Day stamp ✓') +
    '</span>' +
    B('refresh', t('Obnoviť', 'Refresh'), 'textBtn') +
    '</div>' +
    foot();
  if (old)
    Array.from(root.querySelectorAll('button'))
      .find((b) => b.dataset.do === old)
      ?.focus({ preventScroll: true });
}
async function request(action) {
  if (busy) return false;
  if (!valid(device) || (invite && !valid(invite))) {
    unavailable('link');
    return false;
  }
  busy = true;
  root.setAttribute('aria-busy', 'true');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12500);
  try {
    const info = { 'Content-Type': 'application/json', 'x-trnky-player': device };
    if (invite) info['x-trnky-invite'] = invite;
    if (invite && action?.[0] === 'enter') save(ref, device);
    const response = await fetch('/api/trnky', {
      method: 'POST',
      headers: info,
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
      body: JSON.stringify(action ? { revision, action } : {}),
    });
    const result = await response.json();
    if (response.status === 403) {
      data = null;
      failed = true;
      device = null;
      one('dialog')?.close();
      unavailable('link');
      return false;
    }
    if (result.state) {
      const changed = revision !== result.revision || !data || failed;
      data = result.state;
      revision = result.revision;
      failed = false;
      if (invite && data.me && response.ok) {
        save(ref, device);
        invite = null;
      }
      if (action || changed) render();
    }
    if (!response.ok) {
      if (!data) unavailable('offline');
      else notify(word(result.error));
      return false;
    }
    return true;
  } catch {
    failed = true;
    if (action?.[0] === 'enter' && invite) {
      // A lost response after a successful check-in can be recovered
      // with the scoped device key, without spending the code twice.
      try {
        const retry = await fetch('/api/trnky', {
          method: 'POST',
          credentials: 'omit',
          cache: 'no-store',
          signal: AbortSignal.timeout(6000),
          headers: { 'Content-Type': 'application/json', 'x-trnky-player': device },
          body: '{}',
        });
        if (retry.ok) {
          const result = await retry.json();
          if (result.state?.me) {
            data = result.state;
            revision = result.revision;
            invite = null;
            failed = false;
            render();
            return true;
          }
        }
      } catch {}
    }
    if (!data) unavailable('offline');
    else notify(word('offline'));
    return false;
  } finally {
    clearTimeout(timeout);
    root.removeAttribute('aria-busy');
    busy = false;
  }
}
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button[data-do]');
  if (!el || el.disabled || busy) return;
  const [op, v, , n] = el.dataset.do.split(':');
  if (op === 'refresh') {
    await request();
    return;
  }
  if (op === 'close') {
    el.closest('dialog').close();
    return;
  }
  if (!data) return;
  const id = data.id;
  if (op === 'tab') {
    tab = v;
    render();
    return;
  }
  if (op === 'food' || op === 'revoke') {
    const k = Number(el.dataset.do.split(':')[2]);
    const d = document.createElement('dialog');
    d.setAttribute('aria-labelledby', 'dialogTitle');
    d.innerHTML = foodPrompt(data, op, id, k) + B('close', t('Späť', 'Back'), 'light wide');
    document.body.appendChild(d);
    d.showModal();
    d.onclose = () => d.remove();
    return;
  }
  if (op === 'confirmMeal') {
    el.closest('dialog').close();
    const ok = await request([v, id, Number(n)]);
    if (ok && v === 'order') one('.showTicket')?.scrollIntoView({ block: 'center' });
    return;
  }
  const a = v === undefined ? [op, id] : [op, id, Number(v)];
  const ok = await request(a);
  if (ok && op === 'cash') notify(t('Trnky sú na tvojej karte.', 'Tokens added to your card.'));
  if (ok && ['enter', 'apply', 'sign', 'start'].includes(op))
    root.scrollIntoView({ block: 'start' });
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && data && !invite) request();
});
setInterval(() => {
  if (!document.hidden && data && !invite && !one('dialog[open]')) request();
}, 6000);
await request();
ready();
