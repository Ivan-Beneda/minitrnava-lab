import { renderSVG } from './uqr.js';
import { t, sk, fmt, one, csv, notify } from './client.js';
import {
  places,
  cards,
  time,
  END,
  dishes,
  mealOps,
  homes,
  pickups,
  meeting,
  waiting,
  orderFor,
  remaining,
  mealTotals,
  inCity,
  availableCards,
  insight,
  wage,
  dayStatement,
  remainingTasks,
  readyToSign,
} from './data.js';
import { avatar } from './art.js';
const tr = (a) => a[sk ? 0 : 1],
  card = (n) => '#' + String(n + 1).padStart(2, '0'),
  who = (id) => tr(cards[id]),
  food = (k) => dishes[k][sk ? 'sk' : 'en'];
const ticket = (n) => 'J' + String(n).padStart(3, '0');
const coin = (qty) => '<span class="coin">' + fmt(qty) + ' <i>T</i></span>';
const keys = (s) => s.people.map((_, i) => i).filter((i) => s.visits?.[i]);
const B = (key, text, cl = 'light', off = false, extra = '') =>
  '<button type="button" class="' +
  cl +
  '" data-do="' +
  key +
  '" ' +
  (off ? 'disabled ' : '') +
  extra +
  '>' +
  text +
  '</button>';
const select = (key, values, selected) =>
  '<select id="' +
  key +
  '">' +
  values
    .map(
      (label, i) =>
        '<option value="' +
        i +
        '"' +
        (i === selected ? ' selected' : '') +
        '>' +
        label +
        '</option>'
    )
    .join('') +
  '</select>';
const top = (label, title, action = '') =>
  '<div class="sectionHead"><div><span class="smallcap">' +
  label +
  '</span><h1>' +
  title +
  '</h1></div><div class="controls">' +
  action +
  '</div></div>';
const segment = (key, label, yes) => B(key, label, '', false, 'aria-pressed="' + yes + '"');
const actionNames = {
  register: ['Prihláška pripravená', 'Registration ready'],
  walk: ['Vstup na Matrike', 'Desk check-in'],
  reissue: ['Vydaný nový QR kód', 'QR code replaced'],
  admit: ['Denná pečiatka na Matrike', 'Day stamp at the desk'],
  enter: ['Prihlásenie cez QR', 'QR sign-in'],
  leave: ['Odchod zo štadióna', 'Left the stadium'],
  order: ['Rezervácia jedla', 'Food reserved'],
  refund: ['Vrátenie trniek', 'Food order refunded'],
  serve: ['Vydané v jedálni', 'Meal served'],
  apply: ['Pracovná karta', 'Work card'],
  cancel: ['Vrátená karta', 'Card returned'],
  start: ['Začiatok práce', 'Shift started'],
  answer: ['Úloha splnená', 'Task complete'],
  notice: ['Ohlásený odchod', 'Notice given'],
  sign: ['Vystavený výplatný šek', 'Pay voucher issued'],
  cash: ['Výplata v banke', 'Pay collected'],
  buy: ['Lístok do kina', 'Cinema ticket'],
  vote: ['Hlasovanie', 'Voted'],
};
export const portalLabels = actionNames;
export function describe(s, e) {
  if (mealOps.includes(e.op)) {
    const o = s.orders.find((v) => v.number === e.arg);
    return o ? ticket(o.number) + ' · ' + food(o.dish) + ' · ' + dishes[o.dish].price + ' T' : '';
  }
  if (e.op === 'cash') {
    const v = s.stubs.find((v) => v.number === e.arg);
    return v ? '+' + wage(v.mins).net + ' T' : '';
  }
  if (e.op === 'buy') return '−12 T';
  return e.site == null ? '' : places[e.site][sk ? 'sk' : 'en'];
}
export function activity(s, id) {
  const events = insight(s, id)
    .filter((e) => actionNames[e.op])
    .reverse();
  return (
    '<ol class="logList" tabindex="0" aria-label="' + t('Priebeh dňa', 'Activity log') + '">' +
    events
      .map((e) => {
        const detail = describe(s, e);
        return (
          '<li><time>' +
          time(e.at) +
          '</time><div><b>' +
          tr(actionNames[e.op]) +
          '</b>' +
          (detail ? '<small>' + detail + '</small>' : '') +
          '</div></li>'
        );
      })
      .join('') +
    '</ol>'
  );
}
const labels = {
  link: [
    'Vstupný kód už neplatí. Požiadaj o nový QR kód.',
    'This code is no longer valid. Ask for a new QR code.',
  ],
  claimed: ['Táto karta sa už používa. Vyber inú.', 'That card is in use. Pick another one.'],
  sample: ['Použi pripravený vzor preukazu.', 'Use the sample card.'],
  pickup: ['Vyber neskorší čas stretnutia.', 'Choose a later meeting time.'],
  unfinished: [
    'Najskôr dokonči prácu, vyplať platný šek alebo vybav rezerváciu jedla.',
    'Finish the shift, cash any valid voucher or settle the meal reservation first.',
  ],
  visit: ['Skontroluj aktuálny stav karty na Matrike.', 'Check the card status at the registry.'],
  outside: ['Táto karta nemá aktívny vstup.', 'This pass is not checked in.'],
  working: [
    'Najskôr vráť pracovnú kartu alebo dokonči zmenu.',
    'Finish the shift or return the work card first.',
  ],
  repeat: [
    'Každú položku môžeš vybrať iba raz za deň.',
    'Each dish is available once per day per player.',
  ],
  soldout: ['Poslednú porciu si už niekto rezervoval.', 'The final portion is taken.'],
  money: ['Na toto jedlo ti zatiaľ chýbajú trnky.', 'Earn some more tokens first.'],
  receipt: ['Táto objednávka už bola vybavená.', 'This ticket was already settled.'],
  wrong: ['Ešte to nie je správne. Skús inú možnosť.', 'Try another answer.'],
  capacity: ['Miesto medzitým obsadili. Skús iné.', 'That place is taken. Try another one.'],
  voucher: ['Šek už nie je platný.', 'That voucher is not valid.'],
  conflict: [
    'Stav mesta sa zmenil. Skontroluj zobrazené údaje a zopakuj krok.',
    'The day has changed. Check the updated data and try again.',
  ],
  closed: ['Herný deň sa skončil.', 'The city is closed for the day.'],
  offline: ['Spojenie sa prerušilo. Skús obnoviť údaje.', 'Connection lost. Refresh to try again.'],
};
export const portalErrors = labels;
export function counts(s) {
  const ids = keys(s),
    entry = ids.filter((i) => s.visits[i].joined === null).length,
    inside = ids.filter((i) => inCity(s, i)).length;
  const m = mealTotals(s);
  return { ids, entry, inside, exited: ids.length - entry - inside, ...m };
}
export function paySteps(s, id) {
  const p = s.me || s.people[id];
  const work = p.work;
  const report = dayStatement(s, id);
  const own = s.stubs.filter(v => v.person === id);
  const stage = work ? (work.start === null ? 1 : readyToSign(s, work) ? 3 : 2)
    : report.due ? 4 : own.length && own.at(-1).paid !== null ? 5 : 0;
  const steps = [t('Karta', 'Card'), t('Nástup', 'Start'), t('Úlohy', 'Tasks'),
    t('Šek', 'Voucher'), t('Banka', 'Bank')];
  const caption = stage === 5 ? t('Výplata je na karte', 'Pay added to your card')
    : stage === 4 ? t('Šek platí do ', 'Redeem by ') + time(report.validUntil)
    : stage === 3 ? t('Vyzdvihni si šek', 'Collect your voucher')
    : stage === 2 ? t('Splnené úlohy', 'Tasks done') + ' · ' + work.done + ' / 2'
    : stage === 1 ? t('Potvrď nástup', 'Confirm your start')
    : t('Cesta k výplate', 'How to get paid');
  return '<section class="paySteps" aria-label="' + t('Priebeh zmeny', 'Shift progress') + '">' +
    '<b>' + caption + '</b><ol>' +
    steps.map((step, i) => '<li' + (i === stage ? ' aria-current="step"' : '') +
      (i < stage ? ' class="done"' : '') + '><i>' + (i < stage ? '✓' : i + 1) +
      '</i>' + step + '</li>').join('') + '</ol></section>';
}

export function ledgerPanel(s, id) {
  const r = dayStatement(s, id);
  const entry = (label, amount, sign = '') =>
    '<div><dt>' + label + '</dt><dd>' + (amount ? sign : '') + fmt(amount) + ' T</dd></div>';
  return '<section class="dayLedger"><h3>' + t('Výpis z karty', 'Card statement') +
    ' · ' + time(s.minute) + '</h3><dl>' +
    entry(t('Vyplatená hrubá mzda', 'Gross pay collected'), r.gross, '+') +
    entry(t('Mestská daň', 'City tax'), r.tax, '−') +
    entry(t('Kino', 'Cinema'), r.cinema, '−') +
    entry(t('Vydané jedlo', 'Meals collected'), r.served, '−') +
    entry(t('Rezervované jedlo', 'Meals reserved'), r.reserved, '−') +
    entry(t('Zostatok', 'Balance'), r.balance) + '</dl>' +
    (r.due ? '<p class="due">' + t('Ešte v banke', 'Waiting at the bank') + ' · ' +
      fmt(r.due) + ' T · ' + t('najbližší termín ', 'first deadline ') +
      time(r.validUntil) + '</p>' : '') +
    (r.meals.length ? '<p class="due">' + t('Lístky na výdaj', 'Pickup tickets') +
      ' · ' + r.meals.map(ticket).join(', ') + '</p>' : '') +
    '</section>';
}
export function readyForExit(s, id) {
  const tasks = remainingTasks(s, id);
  const names = { bank: t('šek v banke', 'bank voucher'),
    work: t('pracovná karta', 'work card'), meal: t('rezervácia jedla', 'meal reservation') };
  if (!tasks.length) return '<span class="exitOK">' +
    t('Odchod je možný', 'Ready to check out') + '</span>';
  return '<span class="exitPending">' + t('Pred odchodom vyrieš', 'Before exit, settle') + ' ' +
    tasks.map(k => names[k]).join(', ') + '</span>';
}

export function openCounter(dest) {
  adding = false;
  kitchen = dest === 'food';
}

export function serviceLine(s) {
  const r = counts(s);
  return (
    '<div class="serviceLine">' +
    B(
      'tab:gate',
      '<b>' +
        t('Matrika', 'Registry') +
        '</b><span>' +
        t('Čakajú na vstup', 'Awaiting entry') +
        ' ' +
        r.entry +
        ' · ' +
        t('Na štadióne', 'Inside') +
        ' ' +
        r.inside +
        '</span>',
      ''
    ) +
    B(
      'kitchen',
      '<b>' +
        t('Jedáleň', 'Canteen') +
        '</b><span>' +
        t('Na výdaj', 'In queue') +
        ' ' +
        r.open +
        ' · ' +
        t('Vydané', 'Served') +
        ' ' +
        r.served +
        ' · ' +
        r.sales +
        ' T</span>',
      ''
    ) +
    '</div>'
  );
}
// Small original food illustrations share the city map's outline and palette.
export function plate(k) {
  const svg = [
    '<path fill="#ffffff" d="M17 39h71Q84 71 52 71T17 39Z"/><ellipse cx="52" cy="39" rx="35" ry="12" fill="#fff"/><ellipse cx="52" cy="41" rx="30" ry="9" stroke="none" fill="#e96b52"/><path d="M24 50q29 14 56 0" fill="none" stroke="#56c5d0" stroke-width="5"/><path d="M37 22q-5-5 0-10m14 9q-5-5 0-12m14 14q-5-6 0-12" fill="none"/><path d="M44 38q3-9 10 0 11-8 9 2-8 7-19-2Z" fill="#86ba95" stroke-width="1.5"/>',
    '<path d="M16 49h73q0 17-11 17H28Q16 66 16 49Z" fill="#e5a060"/><path d="m18 43 34-15 35 13-27 21z" fill="#ffce53"/><path d="M17 40q-6-4 0-8h68q10 8 0 11-7 9-14 3-10 10-19 2-8 10-17-1-12 5-18-7Z" fill="#86ba95"/><path d="M15 37q2-22 37-22t37 22q-1 6-37 6t-37-6Z" fill="#ffd1a0"/><path d="m32 27 4-2m9 8 3-2m4-8 3-1m11 7h3m8 6h2" fill="none"/>',
    '<path d="M39 22 29 9H17" fill="none" stroke="#21347b" stroke-width="6"/><path d="M24 22h45l-6 46H31z" fill="white"/><path d="M29 36h35l-4 29H34Z" fill="#fbb161" stroke="none"/><path d="M32 40h8v13h-6" fill="#ffd88b" stroke="none"/><path d="M64 44q13-8 17 2 14-9 17 6 1 11-9 18H73q-15-9-9-26Z" fill="#f48473"/><path d="M81 46q-1-9-12-11 12-6 15 5l4-7" fill="#86ba95"/>',
  ];
  return (
    '<svg class="plate" width="104" height="80" viewBox="0 0 104 80" aria-hidden="true"><ellipse cx="53" cy="67" rx="42" ry="6" fill="#21347b" opacity=".11"/><g stroke="#192958" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
    svg[k] +
    '</g></svg>'
  );
}

export function menu(s, id, canOrder) {
  const u = s.people[id];
  return (
    '<div class="foodGrid">' +
    dishes
      .map((d, k) => {
        const left = s.stock?.[k] ?? remaining(s, k),
          order = orderFor(s, id, k);
        let hint =
          left === 0
            ? t('Vypredané', 'Sold out')
            : t('Zostáva porcií', 'Servings left') + ' · ' + left;
        if (order)
          hint = waiting(order)
            ? t('Na výdaj', 'Reserved') + ' · ' + ticket(order.number)
            : t('Vydané', 'Served') + ' · ' + time(order.served);
        const ok = !order && canOrder && u.wallet >= d.price && left > 0;
        const label = order
          ? waiting(order)
            ? t('Zrušiť rezerváciu', 'Cancel reservation')
            : t('Prevzaté', 'Collected')
          : !left
            ? t('Vypredané', 'Sold out')
            : !canOrder
              ? t('Nedostupné', 'Unavailable')
              : u.wallet >= d.price
                ? t('Rezervovať', 'Reserve')
                : t('Chýba', 'Need') + ' ' + (d.price - u.wallet) + ' T';
        return (
          '<article class="dish dish' +
          k +
          '"><div>' +
          plate(k) +
          coin(d.price) +
          '</div><h3>' +
          food(k) +
          '</h3><span>' +
          hint +
          '</span>' +
          B(
            order ? 'revoke:' + id + ':' + order.number : 'food:' + id + ':' + k,
            label,
            order ? 'light' : 'primary',
            order ? !waiting(order) : !ok
          ) +
          '</article>'
        );
      })
      .join('') +
    '</div>'
  );
}
export function foodPrompt(s, op, id, k) {
  const dish = op === 'food' ? k : s.orders.find((o) => o.number === k)?.dish;
  if (dish === undefined) return '';
  const text =
    op === 'food'
      ? t('Zarezervovať porciu?', 'Reserve one serving?')
      : op === 'serveMeal'
        ? t('Potvrdiť výdaj?', 'Confirm pickup?')
        : t('Zrušiť objednávku?', 'Cancel order?');
  const verb =
    op === 'food'
      ? t('Rezervovať', 'Reserve')
      : op === 'serveMeal'
        ? t('Vydať porciu', 'Hand over meal')
        : t('Vrátiť trnky', 'Refund tokens');
  const message =
    op === 'food'
      ? t(
          'Trnky sa odpočítajú teraz. Pred výdajom môžeš objednávku zrušiť a trnky dostaneš späť.',
          'Tokens are reserved now. You can cancel before pickup for a full refund.'
        )
      : op === 'serveMeal'
        ? t(
            'Skontroluj kartu aj číslo objednávky. Po výdaji sa už porcia nedá zrušiť.',
            'Check the card and ticket number. The order cannot be cancelled after pickup.'
          )
        : t(
            'Celá suma sa vráti na hernú kartu. Porcia bude znovu dostupná.',
            'The full amount returns to the player card and the serving goes back into stock.'
          );
  return (
    '<h2 id="dialogTitle">' +
    text +
    '</h2><p>' +
    message +
    '</p><div class="bill">' +
    plate(dish) +
    '<div><small>' +
    who(id) +
    ' ' +
    card(id) +
    (op === 'food' ? '' : ' · ' + ticket(k)) +
    '</small><b>' +
    food(dish) +
    '</b>' +
    coin(dishes[dish].price) +
    '</div></div>' +
    B(
      'confirmMeal:' +
        { food: 'order', revoke: 'refund', serveMeal: 'serve' }[op] +
        ':' +
        id +
        ':' +
        k,
      verb,
      'primary wide'
    )
  );
}
function serveList(s, showAll) {
  const rows = s.orders.filter((o) => (showAll ? !waiting(o) : waiting(o)));
  if (!rows.length)
    return (
      '<p class="blankState">' +
      (showAll
        ? t('Zatiaľ neboli vybavené žiadne objednávky.', 'No settled orders yet.')
        : t('Na výdaj momentálne nikto nečaká.', 'No pending orders.')) +
      '</p>'
    );
  return rows
    .map(
      (o) =>
        '<div class="orderRow"><div class="orderNumber">' +
        ticket(o.number) +
        '</div><div><b>' +
        food(o.dish) +
        '</b><small>' +
        who(o.person) +
        ' ' +
        card(o.person) +
        ' · ' +
        time(o.ordered) +
        ' · ' +
        dishes[o.dish].price +
        ' T</small></div><div class="controls">' +
        (showAll
          ? o.served !== null
            ? t('Vydané', 'Served') + ' ' + time(o.served)
            : t('Zrušené', 'Cancelled') + ' ' + time(o.cancelled)
          : B('serveMeal:' + o.person + ':' + o.number, t('Vydať', 'Serve'), 'primary') +
            B('revoke:' + o.person + ':' + o.number, t('Vrátiť', 'Refund'), 'light')) +
        '</div></div>'
    )
    .join('');
}
export function canteen(s, id, isKitchen, identity) {
  const m = mealTotals(s);
  let body = top(
    t('Modelové občerstvenie', 'Simulated refreshments'),
    t('Jedáleň', 'Canteen'),
    '<div class="subTabs">' +
      segment('shop', t('Ponuka', 'Menu'), !isKitchen) +
      segment('kitchen', t('Výdaj', 'Pickup') + ' · ' + m.open, isKitchen) +
      '</div>'
  );
  if (isKitchen) {
    const facts = [
      [m.open, t('Čakajúce', 'Waiting')],
      [m.served, t('Vydané', 'Served')],
      [m.held + ' T', t('Rezervované', 'Reserved')],
      [m.sales + ' T', t('Tržba', 'Revenue')],
    ];
    body +=
      '<div class="stripFacts">' +
      facts
        .map(([v, label]) => '<div><strong>' + v + '</strong><span>' + label + '</span></div>')
        .join('') +
      '</div><div class="kitchenGrid"><section class="servicePanel"><h2>' +
      t('Na výdaj', 'Ready for pickup') +
      '</h2>' +
      serveList(s, false) +
      '<details><summary>' +
      t('Vybavené objednávky', 'Settled orders') +
      '</summary>' +
      serveList(s, true) +
      '</details></section><section class="servicePanel"><h2>' +
      t('Zostávajúce porcie', 'Remaining servings') +
      '</h2>' +
      dishes
        .map(
          (d, k) =>
            '<div class="stockRow">' +
            plate(k) +
            '<span>' +
            food(k) +
            '</span><b>' +
            remaining(s, k) +
            ' / ' +
            d.stock +
            '</b></div>'
        )
        .join('') +
      B('ordersCSV', t('Objednávky CSV', 'Orders CSV'), 'light wide', !s.orders.length) +
      '</section></div>';
  } else {
    const open = s.orders.filter((o) => o.person === id && waiting(o));
    const txt = !inCity(s, id)
      ? t(
          'Táto karta nemá dennú pečiatku. Začni na Matrike.',
          'This card has no active day stamp. Start at the registry.'
        )
      : s.people[id].work
        ? t(
            'Najprv dokonči prácu alebo vráť pracovnú kartu.',
            'Finish your shift or return the work card first.'
          )
        : s.minute >= END
          ? t('Kuchyňa už neprijíma objednávky.', 'Orders are closed.')
          : t(
              'Z každej položky si môžeš vybrať jednu porciu. Pri okienku povedz číslo objednávky.',
              'Choose one of each item. Show the ticket number at pickup.'
            );
    body +=
      '<div class="mealIntro">' +
      identity +
      '<div><p>' +
      txt +
      '</p>' +
      (open.length
        ? '<strong>' +
          t('Pri okienku ukáž', 'Show at pickup') +
          ' · ' +
          open.map((o) => ticket(o.number)).join(', ') +
          '</strong>'
        : !inCity(s, id)
          ? B('profile:' + id, t('Zobraziť kartu', 'View card'), 'textBtn')
          : s.people[id].wallet < 5
            ? B('return:' + id, t('Zarobiť trnky v meste', 'Earn tokens in town'), 'textBtn')
            : '') +
      '</div></div>' +
      menu(s, id, inCity(s, id) && !s.people[id].work && s.minute < END);
  }
  return (
    body +
    '<p class="cityNote">' +
    t(
      'Ponuka, ceny aj výdaj sú súčasťou simulácie. Skutočné podmienky podujatia uvádza mesto.',
      'Menu, prices and pickup are simulated. See the city for actual event arrangements.'
    ) +
    ' <a href="https://www.trnava.sk/stranka/minitrnava" target="_blank" rel="noopener">miniTrnava ↗</a></p>'
  );
}
function orderCSV(s) {
  csv('trnky-menu.csv', [
    [
      t('Objednávka', 'Ticket'),
      t('Karta', 'Card'),
      t('Jedlo', 'Item'),
      t('Cena', 'Cost'),
      t('Objednané', 'Ordered'),
      t('Vydané', 'Served'),
      t('Vrátené', 'Refunded'),
    ],
    ...s.orders.map((o) => [
      ticket(o.number),
      card(o.person),
      food(o.dish),
      dishes[o.dish].price,
      time(o.ordered),
      o.served === null ? '' : time(o.served),
      o.cancelled === null ? '' : time(o.cancelled),
    ]),
  ]);
}

let draft = null,
  selected = null,
  adding = false,
  kitchen = false;
const kioskInfo = () =>
  '<small class="cityNote">' +
  t(
    'Ukážková prihláška. Na skutočné podujatie sa ňou neprihlásiš.',
    'Demo registration only. It does not enrol a child in the real event.'
  ) +
  '</small>';
function sample(active, id) {
  return (
    '<div class="mockProof ' +
    (active ? 'active' : '') +
    '"><div class="proofSheet"><span>' +
    t('VZOR', 'SAMPLE') +
    '</span><b>VšZP</b><div>' +
    avatar(id) +
    '<div>' +
    who(id) +
    '<small>' +
    t('Vymyslená karta', 'Fictional pass') +
    ' ' +
    card(id) +
    '</small></div></div></div><div><h3>' +
    t('Preukaz poistenca', 'Insurance card') +
    '</h3><p>' +
    t(
      'Použi pripravenú ukážku. Nahratie skutočného dokladu je vypnuté.',
      'Use this mock document. Real document uploads are disabled.'
    ) +
    '</p>' +
    B(
      'sample',
      active
        ? t('Vzor priložený ✓', 'Sample attached ✓')
        : t('Priložiť vzor VšZP', 'Attach VšZP sample'),
      active ? 'proofDone' : 'light',
      false,
      'aria-pressed="' + active + '"'
    ) +
    '</div></div>'
  );
}
function newApplication(s, gate) {
  const ids = availableCards(s);
  if (!ids.length || s.minute >= END)
    return (
      '<section class="servicePanel"><h2>' +
      t('Prihlášky sú uzavreté', 'Registrations closed') +
      '</h2><p>' +
      t(
        'Ukážka má šesť herných kariet. Nový deň obnoví úvodné rozloženie.',
        'There are six sample passes. Start a new day to restore the initial configuration.'
      ) +
      '</p>' +
      B('tab:gate', t('Zobraziť Matriku', 'Open registry')) +
      '</section>'
    );
  if (!draft || !ids.includes(draft.id) || draft.gate !== gate)
    draft = {
      id: ids.includes(1) ? 1 : ids[0],
      adult: 0,
      meet: 0,
      pickup: s.minute < 360 ? 2 : 3,
      proof: false,
      gate,
    };
  const a = draft;
  const available = pickups.map(time);
  return (
    '<div class="familyGrid"><section class="servicePanel registerPanel">' +
    '<div class="step"><span>1</span><h2>' +
    t('Kto príde na štadión?', 'Who is visiting?') +
    '</h2></div>' +
    '<div class="formPair"><label>' +
    t('Modelový rodič', 'Demo parent') +
    select('household', homes.map(tr), a.adult) +
    '</label><label>' +
    t('Čas stretnutia', 'Pickup time') +
    select('pickup', available, a.pickup) +
    '</label></div>' +
    '<div class="whoGrid" role="group" aria-label="' +
    t('Herná postava', 'Character') +
    '">' +
    ids
      .map((i) =>
        B(
          'actor:' + i,
          avatar(i) +
            '<span>' +
            who(i) +
            '<small>' +
            t('Karta', 'Card') +
            ' ' +
            card(i) +
            '</small></span>',
          '',
          false,
          'aria-pressed="' + (a.id === i) + '"'
        )
      )
      .join('') +
    '</div>' +
    '<label>' +
    t('Miesto stretnutia pri odchode', 'Meeting point after the game') +
    select('meeting', meeting.map(tr), a.meet) +
    '</label>' +
    '<div class="step"><span>2</span><h2>' +
    t('Doklad na kontrolu', 'Sample document') +
    '</h2></div>' +
    sample(a.proof, a.id) +
    '</section>' +
    '<aside class="familySummary"><div class="poster">' +
    stadium() +
    '<h2>' +
    t('Mestský zimný štadión', 'Municipal ice rink') +
    '</h2><span>' +
    t('Trnava · Spartakovská', 'Trnava · Spartakovská') +
    '</span></div>' +
    '<div class="servicePanel"><div class="step"><span>3</span><h2>' +
    t('Kontrola údajov', 'Review') +
    '</h2></div><dl class="factsList">' +
    fact(t('Rodina', 'Family'), tr(homes[a.adult])) +
    fact(t('Postava', 'Player'), who(a.id) + ' ' + card(a.id)) +
    fact(t('Stretnutie', 'Meet at'), tr(meeting[a.meet]) + ' · ' + time(pickups[a.pickup])) +
    fact(
      t('Doklad', 'Document'),
      a.proof ? t('Priložený vzor', 'Sample attached') : t('Chýba vzor', 'Attach sample')
    ) +
    '</dl>' +
    (pickups[a.pickup] <= s.minute ? '<p role="alert">' + tr(labels.pickup) + '</p>' : '') +
    B(
      gate ? 'registerHere' : 'registerNow',
      gate
        ? t('Vydať kartu na mieste', 'Issue walk-in pass')
        : t('Vytvoriť vstupný QR kód', 'Create entry QR code'),
      'primary wide',
      !a.proof || pickups[a.pickup] <= s.minute
    ) +
    kioskInfo() +
    '</div></aside></div>'
  );
}
function fact(label, value) {
  return '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>';
}
function stadium() {
  return '<svg class="rink" viewBox="0 0 350 110" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="277" cy="50" r="44" fill="#c6a171" stroke="none"/><path d="M8 99h334M49 89V53h251v46M136 30V13l13 4-13 5M178 30V7l16 5-16 5M221 29V14l14 3-14 5"/><path d="M30 55Q162-3 320 55l-5 5H35Z" fill="#21347b"/><path d="M49 77h251M58 60v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17m13-17v17M129 98V79h91v19m-76-18v19m15-19v19m16-19v19m15-19v19m15-19v19M55 92h66m105 0h61M59 85h62m105 0h61"/><path d="M30 99V79m0 8Q5 86 14 71q-1-23 13-21c11-4 18 2 17 18 12 7 3 19-14 19ZM309 99V82m2 6c-13 0-19-8-13-15-1-15 17-17 20-6 10-1 16 21-7 21Z" fill="#86ba95" stroke="#fff"/><path d="M30 75v24m-8-27 8 7 7-5m274 25V75m-3 4 3 3 5-5M91 18q5-6 12 0 4-6 10-6M64 28q5-3 10 1 4-6 10-5"/></svg>';
}

function linkFor(code) {
  const url = new URL('./', location.href);
  url.searchParams.set('lang', sk ? 'sk' : 'en');
  url.searchParams.set('vstup', '1');
  url.hash = 'trnky=' + code;
  return url.href;
}
function qrPanel(s, id) {
  const v = s.visits[id],
    valid = v.code && v.validUntil * 1000 > Date.now(),
    connected = v.joined !== null;
  const label = t('Vstupná karta', 'Entry pass') + ' ' + card(id);
  if (v.left !== null)
    return (
      '<div class="settled">' +
      avatar(id) +
      '<h3>' +
      t('Návšteva ukončená', 'Visit complete') +
      '</h3><span>' +
      time(v.joined) +
      ' – ' +
      time(v.left) +
      '</span></div>'
    );
  const replaceButton = B(
    'newCode:' + id,
    connected ? t('Vymeniť QR kód', 'Replace QR code') : t('Nový QR kód', 'New QR code'),
    'light wide',
    s.minute >= END
  );
  if (!valid && !v.paired && (!connected || v.code || v.validUntil))
    return (
      '<div class="settled">' +
      avatar(id) +
      '<h3>' +
      t('QR kód vypršal', 'QR code expired') +
      '</h3><p>' +
      t(
        'Vydaj nový kód alebo potvrď vstup priamo na Matrike.',
        'Issue a new code or check in at the registry.'
      ) +
      '</p>' +
      replaceButton +
      (!connected
        ? B('admitOne:' + id, t('Vstup bez mobilu', 'Check in without a phone'), 'textBtn')
        : '') +
      '</div>'
    );
  if (valid) {
    const href = linkFor(v.code);
    return (
      '<div class="scanPanel"><span class="smallcap">' +
      label +
      '</span><div class="qrBox" role="img" aria-label="' +
      label +
      '">' +
      renderSVG(href, { ecc: 'M', border: 4 }) +
      '</div>' +
      '<b class="codeTimer" data-expires="' +
      v.validUntil +
      '"></b><p>' +
      t(
        'Naskenuj fotoaparátom telefónu. Otvorí sa iba táto herná karta. Kód funguje raz.',
        'Use your phone camera. The link opens this player’s card once.'
      ) +
      '</p>' +
      '<a href="' +
      href +
      '" class="primary wide openPhone" target="_blank" rel="noopener noreferrer">' +
      t('Otvoriť vstup tu', 'Open entry on this device') +
      ' ↗</a>' +
      (!connected
        ? B('admitOne:' + id, t('Vstup bez mobilu', 'Check in without a phone'), 'light wide')
        : '') +
      '<div class="controls">' +
      B('printOne', t('Tlačiť kartu', 'Print card'), 'textBtn') +
      B('newCode:' + id, t('Vymeniť kód', 'Replace code'), 'textBtn') +
      '</div></div>'
    );
  }
  return (
    '<div class="settled">' +
    avatar(id) +
    '<h3>' +
    t('Denná pečiatka', 'Day stamp') +
    ' ✓</h3><span>' +
    time(v.joined) +
    ' · ' +
    (v.paired ? t('Telefón pripojený', 'Phone linked') : t('Na Matrike', 'At registry')) +
    '</span>' +
    B('return:' + id, t('Otvoriť mesto', 'Open city'), 'primary wide') +
    B('eat:' + id, t('Pozrieť jedáleň', 'View canteen'), 'light wide') +
    (v.paired
      ? replaceButton
      : B('newCode:' + id, t('Pripojiť telefón', 'Link a phone'), 'light wide', s.minute >= END)) +
    B('leaveOne:' + id, t('Potvrdiť odchod', 'Check out'), 'textBtn', remainingTasks(s, id).length > 0) +
    '</div>'
  );
}
export function updateClock() {
  const indicator = one('.codeTimer');
  if (!indicator) return;
  const n = Math.max(0, Number(indicator.dataset.expires) - Math.floor(Date.now() / 1000));
  indicator.textContent = n
    ? t('Platí ešte ', 'Valid for ') + Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
    : t('Kód vypršal. Vydaj nový kód.', 'Code expired. Issue a new code.');
  if (!n) {
    const link = one('.openPhone');
    if (link) link.removeAttribute('href');
    const qr = one('.qrBox');
    if (qr) qr.hidden = true;
  }
}
function stateOf(v) {
  return v.left !== null
    ? t('Odišlo', 'Checked out')
    : v.joined === null
      ? t('Čaká na vstup', 'Awaiting entry')
      : t('Na štadióne', 'At the stadium');
}
function profile(s, id) {
  const v = s.visits[id],
    p = s.people[id],
    active = inCity(s, id);
  let text = stateOf(v);
  if (active && p.work) text = places[p.work.place][sk ? 'sk' : 'en'];
  const dates = tr(meeting[v.meeting]) + ' · ' + time(pickups[v.pickup]);
  const late = active && s.minute >= pickups[v.pickup];
  return (
    '<div class="profileLayout"><section class="servicePanel passCard"><div class="passHeading">' +
    avatar(id) +
    '<div><span class="smallcap">' +
    tr(homes[v.guardian]) +
    '</span><h2>' +
    who(id) +
    ' ' +
    card(id) +
    '</h2></div></div>' +
    qrPanel(s, id) +
    '<div class="paperOnly">' +
    t(
      'Ukážková karta · miniTrnava · bez platnosti na skutočnom podujatí',
      'Demo pass · miniTrnava · not valid for the real event'
    ) +
    '</div></section>' +
    '<div class="profileInfo"><div class="servicePanel"><div class="between"><div><span class="smallcap">' +
    t('Dnešná aktivita', 'Today') +
    '</span><h2>' +
    text +
    '</h2></div>' +
    coin(p.wallet) +
    '</div><dl class="factsList">' +
    fact(t('Stretnutie', 'Meet at'), dates) +
    fact(
      t('Vzor preukazu', 'Sample card'),
      v.proof === 'checked' ? t('Skontrolovaný', 'Checked') : t('Priložený', 'Attached')
    ) +
    fact(t('Príchod', 'Arrival'), v.joined === null ? '—' : time(v.joined)) +
    fact(t('Odchod', 'Exit'), v.left === null ? '—' : time(v.left)) +
    '</dl>' +
    (active ? '<p class="exitStatus">' + readyForExit(s, id) + '</p>' : '') +
    (v.joined !== null ? ledgerPanel(s, id) : '') +
    (late
      ? '<p class="attention">' +
        t(
          'Nastal dohodnutý čas stretnutia. Skontroluj stav na Matrike.',
          'It is time to meet. Check the registry before leaving.'
        ) +
        '</p>'
      : '') +
    '</div><section class="servicePanel"><div class="between"><h2>' +
    t('Priebeh dňa', 'Activity log') +
    '</h2>' +
    B('refresh', t('Obnoviť', 'Refresh'), 'textBtn') +
    '</div>' +
    activity(s, id) +
    '</section></div></div>'
  );
}
function familyView(s) {
  const ids = keys(s);
  if (!ids.includes(selected)) selected = ids[0] ?? null;
  if (!ids.length || adding === 'home') {
    return (
      top(
        t('Rodič · skúšobná registrácia', 'Parent · demo registration'),
        t('Prihláška do miniTrnavy', 'Register for miniTrnava'),
        ids.length ? B('profile:' + ids[0], t('Moje karty', 'My passes')) : ''
      ) + newApplication(s, false)
    );
  }
  const v = s.visits[selected];
  const siblings = ids.filter((i) => s.visits[i].guardian === v.guardian);
  const nav =
    '<div class="familyNav"><label>' +
    t('Modelová rodina', 'Sample family') +
    '<select id="familySwitch">' +
    [...new Set(ids.map((i) => s.visits[i].guardian))]
      .map(
        (i) =>
          '<option value="' +
          i +
          '" ' +
          (i === v.guardian ? 'selected' : '') +
          '>' +
          tr(homes[i]) +
          '</option>'
      )
      .join('') +
    '</select></label><div class="subTabs">' +
    siblings.map((i) => segment('profile:' + i, who(i), i === selected)).join('') +
    '</div></div>';
  return (
    top(
      t('Rodič', 'Parent'),
      t('Rodinné karty', 'Family passes'),
      B(
        'addHome',
        t('Pridať dieťa', 'Add child'),
        'primary',
        !availableCards(s).length || s.minute >= END
      )
    ) +
    nav +
    profile(s, selected)
  );
}
function registry(s) {
  const { ids, entry, inside, exited } = counts(s);
  if (adding === 'gate')
    return (
      top(
        t('Matrika', 'Registry'),
        t('Registrácia na mieste', 'Walk-in registration'),
        B('backGate', t('Späť', 'Back'))
      ) + newApplication(s, true)
    );
  return (
    top(
      t('Vstup na štadión', 'Stadium entrance'),
      t('Matrika', 'Registry'),
      B('enrolCSV', t('Návštevy CSV', 'Visits CSV'), 'light', !ids.length) +
        B(
          'addGate',
          t('Registrovať na mieste', 'Register here'),
          'primary',
          !availableCards(s).length || s.minute >= END
        )
    ) +
    '<div class="stripFacts">' +
    [
      [ids.length, t('Prihlášky', 'Registered')],
      [entry, t('Čaká na vstup', 'Awaiting entry')],
      [inside, t('Na štadióne', 'Inside')],
      [exited, t('Odišli', 'Left')],
    ]
      .map(([v, label]) => '<div><strong>' + v + '</strong><span>' + label + '</span></div>')
      .join('') +
    '</div>' +
    '<section class="servicePanel"><div class="between"><h2>' +
    t('Dnešné návštevy', 'Today’s visits') +
    '</h2>' +
    B('refresh', t('Obnoviť', 'Refresh'), 'textBtn') +
    '</div><p>' +
    t(
      'Sleduješ prihlásené postavy. Šesť základných herných kariet máš k dispozícii aj na voľnú hru.',
      'This list tracks registered visitors. Six sample cards are also available for free play.'
    ) +
    '</p>' +
    (ids.length
      ? ids
          .sort((a, b) => Number(s.visits[a].joined !== null) - Number(s.visits[b].joined !== null))
          .map((id) => {
            const v = s.visits[id],
              done = v.left !== null,
              inside = v.joined !== null;
            return (
              '<div class="registryRow" data-player="' + id + '" tabindex="-1"><div class="kidName">' +
              avatar(id) +
              '<div><b>' +
              who(id) +
              ' ' +
              card(id) +
              '</b><small>' +
              tr(homes[v.guardian]) +
              '</small></div></div><div><b>' +
              stateOf(v) +
              '</b><small>' +
              (inside
                ? time(v.joined) +
                  (done ? ' → ' + time(v.left) : ' · ' + t('pečiatka ✓', 'stamped ✓'))
                : t('Vzor priložený', 'Sample ready')) +
              '</small></div><div><b>' +
              tr(meeting[v.meeting]) +
              '</b><small>' +
              t('Stretnutie', 'Pickup') +
              ' · ' +
              time(pickups[v.pickup]) +
              '</small>' + (inside && !done ? readyForExit(s, id) : '') + '</div><div class="controls">' +
              B('profile:' + id, t('Karta', 'Card')) +
              (done
                ? ''
                : inside
                  ? B('leaveOne:' + id, t('Odchod', 'Exit'), 'primary', remainingTasks(s, id).length > 0)
                  : B('admitOne:' + id, t('Potvrdiť vstup', 'Admit'), 'primary', s.minute >= END)) +
              '</div></div>'
            );
          })
          .join('')
      : '<div class="noVisitors">' +
        stadium() +
        '<h3>' +
        t('Zatiaľ tu nikto nie je', 'No registered visitors yet') +
        '</h3><p>' +
        t(
          'Priprav prihlášku ako rodič alebo vybav vstup na mieste.',
          'Prepare a parent registration or add a walk-in visitor.'
        ) +
        '</p>' +
        B('addHome', t('Skúsiť registráciu s QR', 'Try QR registration'), 'primary') +
        '</div>') +
    '</section>'
  );
}

export function portal(tab, s, person, identity) {
  if (tab === 'home') return familyView(s);
  if (tab === 'gate') return registry(s);
  return canteen(s, person, kitchen, identity);
}
export function clearPortal() {
  draft = null;
  selected = null;
  adding = false;
  kitchen = false;
}
export function tabChanged(next) {
  if (adding !== next) adding = false;
  if (next === 'food') kitchen = false;
}
export function changePortalInput(el, s) {
  if (el.id === 'familySwitch') {
    selected = keys(s).find((i) => s.visits[i].guardian === Number(el.value));
    return true;
  }
  if (!draft) return false;
  const fields = { household: 'adult', meeting: 'meet', pickup: 'pickup' };
  if (!Object.hasOwn(fields, el.id)) return false;
  draft[fields[el.id]] = Number(el.value);
  return true;
}
function visitCSV(s) {
  csv('trnky-vstup.csv', [
    [
      t('Postava', 'Character'),
      t('Karta', 'Card'),
      t('Stav', 'State'),
      t('Vstup', 'Entry'),
      t('Odchod', 'Exit'),
      t('Stretnutie', 'Pickup'),
      t('Miesto', 'Place'),
    ],
    ...keys(s).map((i) => {
      const v = s.visits[i];
      return [
        who(i),
        card(i),
        stateOf(v),
        v.joined === null ? '' : time(v.joined),
        v.left === null ? '' : time(v.left),
        time(pickups[v.pickup]),
        tr(meeting[v.meeting]),
      ];
    }),
  ]);
}
export const portalOps = new Set([
  'registerHere',
  'registerNow',
  'actor',
  'sample',
  'profile',
  'addHome',
  'backGate',
  'addGate',
  'newCode',
  'admitOne',
  'leaveOne',
  'confirmVisit',
  'eat',
  'shop',
  'kitchen',
  'food',
  'serveMeal',
  'revoke',
  'confirmMeal',
  'ordersCSV',
  'enrolCSV',
  'printOne',
]);
export async function portalClick(el, s, api, modal, go, current) {
  const [op, v, k, l] = el.dataset.do.split(':'),
    a = Number(v),
    b = Number(k),
    c = Number(l);
  const keep = () => go(current);
  switch (op) {
    case 'registerHere':
    case 'registerNow': {
      if (!draft?.proof) return;
      const { id, adult, meet, pickup } = draft,
        walk = op === 'registerHere';
      if (await api.send(walk ? 'walk' : 'register', id, adult, meet, pickup, 1)) {
        adding = false;
        selected = id;
        draft = null;
        go(walk ? 'gate' : 'home', id, true);
        if (walk) notify(t('Denná pečiatka vydaná.', 'Day stamp issued.'));
      }
      return;
    }
    case 'actor':
      draft.id = a;
      keep();
      return;
    case 'sample':
      draft.proof = !draft.proof;
      keep();
      return;
    case 'profile':
      selected = a;
      adding = false;
      go('home', a, true);
      return;
    case 'addHome':
    case 'addGate': {
      const dest = op === 'addGate' ? 'gate' : 'home';
      adding = dest;
      const h = s.visits[selected]?.guardian;
      draft = null;
      if (dest === 'home' && h !== undefined && availableCards(s).length) {
        draft = {
          id: availableCards(s)[0],
          adult: h,
          meet: s.visits[selected].meeting,
          pickup: s.visits[selected].pickup,
          proof: false,
          gate: false,
        };
      }
      go(dest, null, true);
      return;
    }
    case 'backGate':
      adding = false;
      go('gate');
      return;
    case 'admitOne':
    case 'leaveOne':
    case 'newCode': {
      const visit = s.visits[a];
      if (!visit) return;
      const admit = op === 'admitOne',
        replace = op === 'newCode';
      const title = admit
        ? t('Potvrdiť vstup?', 'Check in?')
        : replace
          ? t('Vydať nový QR kód?', 'Issue a new QR code?')
          : t('Ukončiť návštevu?', 'End this visit?');
      const note = admit
        ? t(
            'Matrika skontroluje priložený vzor a vydá dennú pečiatku. Existujúci QR kód prestane platiť.',
            'The registry checks the sample card and issues the day stamp. The current QR code will expire.'
          )
        : replace
          ? t(
              'Pôvodný kód aj prístup na predošlom telefóne prestanú platiť. Trnky aj záznamy zostanú na karte.',
              'The old code and the previously linked phone will lose access. The balance and history will stay on the card.'
            )
          : t(
              'Zaznamená sa čas odchodu a prepojený telefón stratí prístup ku karte.',
              'This records the exit time and ends access from the linked phone.'
            );
      const verb = admit
        ? t('Skontrolované, vydať pečiatku', 'Checked, issue stamp')
        : replace
          ? t('Vydať nový kód', 'Issue code')
          : t('Potvrdiť odchod', 'Confirm exit');
      modal(
        '<h2 id="dialogTitle">' +
          title +
          '</h2><p>' +
          note +
          '</p><div class="bill">' +
          avatar(a) +
          '<div><strong>' +
          who(a) +
          ' ' +
          card(a) +
          '</strong><small>' +
          tr(homes[visit.guardian]) +
          ' · ' +
          time(s.minute) +
          '</small></div></div>' +
          B(
            'confirmVisit:' + (admit ? 'admit' : replace ? 'reissue' : 'leave') + ':' + a,
            verb,
            'primary wide'
          )
      );
      return;
    }
    case 'confirmVisit':
      el.closest('dialog').close();
      if (await api.send(v, b)) {
        selected = b;
        adding = false;
        go(current === 'gate' && v !== 'reissue' ? 'gate' : 'home', b);
        notify(
          v === 'admit'
            ? t('Vstup potvrdený.', 'Checked in.')
            : v === 'reissue'
              ? t('Nový kód je pripravený.', 'New code ready.')
              : t('Odchod zaznamenaný.', 'Exit recorded.')
        );
      }
      return;
    case 'shop':
    case 'eat':
      kitchen = false;
      go('food', op === 'eat' ? a : null, true);
      return;
    case 'kitchen':
      kitchen = true;
      go('food', null, true);
      return;
    case 'food':
    case 'revoke':
    case 'serveMeal':
      modal(foodPrompt(s, op, a, b));
      return;
    case 'confirmMeal':
      el.closest('dialog').close();
      if (await api.send(v, b, c))
        notify(
          v === 'serve'
            ? t('Porcia vydaná.', 'Meal served.')
            : v === 'order'
              ? t('Rezervované. Ukáž číslo pri výdaji.', 'Reserved. Show the ticket at pickup.')
              : t('Trnky sú späť na karte.', 'Tokens refunded.')
        );
      return;
    case 'ordersCSV':
      orderCSV(s);
      return;
    case 'enrolCSV':
      visitCSV(s);
      return;
    case 'printOne':
      window.print();
      return;
  }
}
