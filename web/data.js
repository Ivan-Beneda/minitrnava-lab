// Labels and a finite set of learning activities. No text entry or real identities.
export const places = [
  {
    sk: 'Záhradníctvo',
    en: 'Garden',
    color: '#286844',
    job: ['Záhradník', 'Gardener'],
    seats: 2,
    text: [
      'Priprav záhon a zisti, čo rastlinkám chýba.',
      'Prepare a bed and work out what a plant needs.',
    ],
    tasks: [
      [
        'Ktorá časť rastliny nasáva vodu z pôdy?',
        'Which part absorbs water from the soil?',
        ['List', 'Leaf'],
        ['Koreň', 'Root'],
        ['Kvet', 'Flower'],
        1,
      ],
      [
        'Sú štyri záhony. Na každý treba tri semená. Koľko ich vezmeš?',
        'Four beds each need three seeds. How many do you need?',
        ['12', '12'],
        ['7', '7'],
        ['14', '14'],
        0,
      ],
    ],
  },
  {
    sk: 'Noviny',
    en: 'Newspaper',
    color: '#36629e',
    job: ['Redaktor', 'Reporter'],
    seats: 2,
    text: [
      'Skontroluj správu a priprav vydanie novín. Najprv dokonči kurz na univerzite.',
      'Check a report and prepare the print run. Finish the university course first.',
    ],
    course: true,
    tasks: [
      [
        'Správu si počul od kamaráta. Čo spravíš pred vydaním?',
        'You heard a story from a friend. What comes before publication?',
        ['Vymyslím dátum', 'Invent a date'],
        ['Pošlem ju do tlače', 'Print it'],
        ['Overím ju pri zdroji', 'Check the source'],
        2,
      ],
      [
        'Z 30 výtlačkov už čitatelia vzali 17. Koľko ostáva?',
        'Readers took 17 of 30 copies. How many are left?',
        ['13', '13'],
        ['17', '17'],
        ['23', '23'],
        0,
      ],
    ],
  },
  {
    sk: 'Dielňa',
    en: 'Workshop',
    color: '#a34c29',
    job: ['Staviteľ', 'Builder'],
    seats: 1,
    text: ['Pomôž zhotoviť a skontrolovať novú lavičku.', 'Help build and inspect a new bench.'],
    tasks: [
      [
        'Doska meria 120 cm. Rozdelíš ju na tri rovnaké diely. Koľko meria jeden?',
        'A plank is 120 cm long. How long is each of three equal pieces?',
        ['60 cm', '60 cm'],
        ['30 cm', '30 cm'],
        ['40 cm', '40 cm'],
        2,
      ],
      [
        'Ktorou pomôckou overíš, či sedadlo leží vodorovne?',
        'Which tool checks whether the seat is level?',
        ['Váhou', 'Scales'],
        ['Vodováhou', 'Spirit level'],
        ['Kružidlom', 'Compass'],
        1,
      ],
    ],
  },
  {
    sk: 'Univerzita',
    en: 'University',
    color: '#704f9f',
    job: ['Študent', 'Student'],
    seats: 3,
    text: [
      'Absolvuj krátky kurz médií. Diplom ti otvorí prácu v novinách.',
      'Take a media class. A diploma unlocks work at the newspaper.',
    ],
    tasks: [
      [
        'Ktorú vetu môže redaktor overiť spočítaním?',
        'Which statement can a reporter verify by counting?',
        ['Mesto má osem stanovíšť.', 'The city has eight stations.'],
        ['Kino je najlepšie.', 'The cinema is the best.'],
        ['Hudba je krásna.', 'The music is beautiful.'],
        0,
      ],
      [
        'Na plagáte je stará fotka. Čo si máš pred použitím zistiť?',
        'What should you check before reusing a photo from a poster?',
        ['Farbu rámu', 'The frame colour'],
        ['Autora a povolenie', 'Author and permission'],
        ['Veľkosť steny', 'The size of the wall'],
        1,
      ],
    ],
  },
  {
    sk: 'Pekáreň',
    en: 'Bakery',
    color: '#905120',
    job: ['Pekár', 'Baker'],
    seats: 2,
    text: [
      'Rozpočítaj suroviny a rozdeľ pečivo do košíkov.',
      'Scale a recipe and divide the bread between baskets.',
    ],
    tasks: [
      [
        'Na jednu dávku stačí 250 g múky. Koľko potrebuješ na dve?',
        'One batch needs 250 g of flour. How much for two?',
        ['125 g', '125 g'],
        ['500 g', '500 g'],
        ['750 g', '750 g'],
        1,
      ],
      [
        'Rozdeľ 18 rožkov rovnomerne do troch košíkov. Koľko bude v každom?',
        'Split 18 rolls evenly between three baskets. How many in each?',
        ['3', '3'],
        ['9', '9'],
        ['6', '6'],
        2,
      ],
    ],
  },
  {
    sk: 'Banka',
    en: 'Bank',
    color: '#276978',
    text: [
      'Tu si vyberieš výplatu za dokončenú prácu aj štúdium.',
      'Redeem a signed work or study voucher here.',
    ],
  },
  {
    sk: 'Radnica',
    en: 'Town hall',
    color: '#ad4345',
    text: [
      'Vyber, na čo mesto použije vyzbierané trnky. Každá karta má jeden hlas.',
      'Choose what to fund with the city’s tokens. One vote per card.',
    ],
  },
  {
    sk: 'Kino',
    en: 'Cinema',
    color: '#a53266',
    text: [
      'Kúp si lístok za 12 trniek a pozri si krátky film zo života mesta.',
      'Spend 12 tokens on a ticket and watch a short story about the city.',
    ],
  },
];
export const cards = [
  ['Vrabec', 'Sparrow'],
  ['Líška', 'Fox'],
  ['Žabka', 'Frog'],
  ['Sova', 'Owl'],
  ['Ježko', 'Hedgehog'],
  ['Mačka', 'Cat'],
];
export const projects = [
  ['Stromy pri škole', 'Trees by the school'],
  ['Fontána na námestí', 'A public fountain'],
  ['Čitateľský kútik', 'Reading corner'],
];
export const END = 390;
export const FEE = 12;
export const GRANT = 20;
export const time = (n) =>
  String(8 + Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
export const wage = (mins) => ({
  gross: (mins / 15) * 20,
  tax: (mins / 15) * 5,
  net: (mins / 15) * 15,
});
export const workers = (s, k) =>
  s.people.map((p, id) => (p.work?.place === k ? id : -1)).filter((id) => id >= 0);
export const free = (s, k) => s.limits[k] - workers(s, k).length;
// The last valid game minute is exactly half an hour after signing.
export const deadline = (v) => v.start + v.mins + 30;
export const pending = (s, v) => v.paid === null && s.minute <= deadline(v);
export const collectable = (s, id) => s.stubs.filter((v) => v.person === id && pending(s, v));
export const votes = (s) => projects.map((_, k) => s.people.filter((p) => p.vote === k).length);
export function totals(s) {
  const paid = s.stubs.filter((v) => v.paid !== null);
  const tax = paid.reduce((n, x) => n + wage(x.mins).tax, 0);
  const earnings = paid.reduce((n, x) => n + wage(x.mins).gross, 0);
  const sales = s.people.filter((p) => p.ticket).length * FEE;
  const grant = s.funded === null ? 0 : GRANT;
  return {
    paid: paid.length,
    earned: earnings,
    tax,
    grant,
    sales,
    funds: tax + sales + mealTotals(s).sales - grant,
    owed: s.stubs.filter((x) => pending(s, x)).reduce((n, x) => n + wage(x.mins).net, 0),
  };
}
export function readyToSign(s, w) {
  return (
    !!w &&
    w.start !== null &&
    w.done === 2 &&
    w.notice !== null &&
    s.minute - w.start >= 30 &&
    s.minute - w.notice >= 15
  );
}
export function waitTime(s, w) {
  return w.start === null
    ? 0
    : Math.max(0, w.start + 30 - s.minute, w.notice === null ? 15 : w.notice + 15 - s.minute);
}

// The menu, prices, households and meeting points are illustrative.
// The simulation deliberately accepts no names, phone numbers or images.
export const homes = [
  ['Rodina Lipka', 'Linden family'],
  ['Rodina Javor', 'Maple family'],
  ['Rodina Breza', 'Birch family'],
];
export const meeting = [
  ['Hlavný vstup', 'Main entrance'],
  ['Pri Matrike', 'Registry desk'],
  ['Pri fontáne', 'Fountain'],
];
export const pickups = [240, 300, 360, 390];
export const dishes = [
  { sk: 'Paradajková polievka', en: 'Tomato soup', price: 12, stock: 3 },
  { sk: 'Syrová žemľa', en: 'Cheese roll', price: 9, stock: 2 },
  { sk: 'Jablková šťava', en: 'Apple juice', price: 5, stock: 4 },
];
export const registryOps = ['register', 'walk', 'reissue', 'admit', 'enter', 'leave'];
export const mealOps = ['order', 'refund', 'serve'];
export const orderFor = (s, id, k) =>
  (s.orders || []).find((o) => o.person === id && o.dish === k && o.cancelled === null);
export const waiting = (o) => o.served === null && o.cancelled === null;
export const remaining = (s, k) =>
  dishes[k].stock - (s.orders || []).filter((o) => o.dish === k && o.cancelled === null).length;
export function mealTotals(s) {
  const orders = (s.orders || []).filter((o) => o.cancelled === null);
  const value = (selected) => selected.reduce((sum, o) => sum + dishes[o.dish].price, 0);
  const open = orders.filter(waiting),
    done = orders.filter((o) => o.served !== null);
  return { open: open.length, held: value(open), served: done.length, sales: value(done) };
}
export function availableCards(s) {
  return s.people.flatMap((p, id) =>
    !p.work &&
    p.wallet === 0 &&
    !p.course &&
    p.vote === null &&
    !p.ticket &&
    !s.visits?.[id] &&
    !s.stubs.some((v) => v.person === id)
      ? [id]
      : []
  );
}
export const inCity = (s, id) => {
  const v = s.visits?.[id];
  return !v || (v.joined !== null && v.left === null);
};
export const insight = (s, id) =>
  s.events.filter((e) => e.id === id && !['tick', 'limit', 'fund'].includes(e.op));

// The same arithmetic works on the full host state and the scoped phone response.
// Never use another card's tickets, work or vouchers to calculate a statement.
export function dayStatement(s, id) {
  const person = s.me ? (s.id === id ? s.me : null) : s.people[id];
  if (!person) return null;
  let gross = 0, tax = 0, reserved = 0, served = 0, due = 0;
  let validUntil = null;
  for (const stub of s.stubs) {
    if (stub.person !== id) continue;
    const pay = wage(stub.mins);
    if (stub.paid !== null) {
      gross += pay.gross;
      tax += pay.tax;
    } else if (pending(s, stub)) {
      due += pay.net;
      validUntil = Math.min(validUntil ?? Infinity, deadline(stub));
    }
  }
  const meals = [];
  for (const order of s.orders || []) {
    if (order.person !== id || order.cancelled !== null) continue;
    const amount = dishes[order.dish].price;
    if (waiting(order)) {
      reserved += amount;
      meals.push(order.number);
    } else served += amount;
  }
  const cinema = person.ticket ? FEE : 0;
  const balance = gross - tax - reserved - served - cinema;
  return { gross, tax, cinema, reserved, served, balance, due, validUntil, meals };
}

export function remainingTasks(s, id) {
  const p = s.people[id];
  const statement = dayStatement(s, id);
  const items = [];
  if (statement.due) items.push('bank');
  if (p.work) items.push('work');
  if (statement.meals.length) items.push('meal');
  return items;
}

// Read-only organiser queue. One visit can legitimately need several desks.
export function deskQueue(s) {
  const result = [];
  for (const [id, person] of s.people.entries()) {
    const visit = s.visits?.[id];
    if (visit?.left != null) continue;
    if (visit && visit.joined === null) {
      if (s.minute < END) result.push({ kind: 'entry', id, by: null });
      continue;
    }
    const report = dayStatement(s, id);
    const pickup = visit ? pickups[visit.pickup] : null;
    const soon = pickup != null && pickup <= s.minute + 30;
    if (report.due) {
      result.push({ kind: 'bank', id, by: report.validUntil, amount: report.due });
    }
    if (report.meals.length) {
      result.push({ kind: 'meal', id, by: pickup, tickets: report.meals });
    }
    const w = person.work;
    if (w) {
      if (w.start === null) result.push({ kind: 'start', id, by: Math.min(pickup ?? END, END - 30) });
      else if (readyToSign(s, w)) result.push({ kind: 'sign', id, by: pickup });
      else if (soon || s.minute >= END - 30) result.push({ kind: 'work', id, by: pickup ?? END });
    }
    if (soon && !remainingTasks(s, id).length) {
      result.push({ kind: 'pickup', id, by: pickup });
    }
  }
  const priority = ['bank', 'pickup', 'sign', 'start', 'work', 'meal', 'entry'];
  return result.sort((a, b) => (a.by ?? Infinity) - (b.by ?? Infinity) ||
    priority.indexOf(a.kind) - priority.indexOf(b.kind) || a.id - b.id);
}
