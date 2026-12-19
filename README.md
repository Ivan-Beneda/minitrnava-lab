# Trnky

Run a small city for six fictional animals. Register a family, open the child’s pass on a second device, earn a wage at a station and spend it at the canteen. The parent sees the day unfold on a timeline. The organisers share a clock, a job board and a budget.

[Open the demo](https://ivan-beneda.vezen.chatgpt.site/?p=minitrnava-lab&lang=en) · [Slovenská verzia](https://ivan-beneda.vezen.chatgpt.site/?p=minitrnava-lab) · [Portfolio source](https://github.com/Ivan-Beneda/portfolio)

![An independent miniTrnava city game with a job board, station desk, bank and organiser dashboard](docs/preview.webp)

## Try the family journey

[Open Parent](https://ivan-beneda.vezen.chatgpt.site/play/minitrnava-lab/?lang=en&tab=home) · [Otvoriť prihlášku](https://ivan-beneda.vezen.chatgpt.site/play/minitrnava-lab/?lang=sk&tab=home)

1. Choose Fox, a fictional family and a meeting point. Attach the VšZP sample card and create an entry QR code. There is no file picker and there are no personal data fields.
2. Scan the code with a phone camera or select **Open entry on this device**. Confirm **Enter the city**. The registration desk also supports walk-ins without a phone.
3. On the phone, take the garden job. Start a shift, solve a task, give notice and finish the second task. Sign the voucher and collect 30 tokens. The phone can simulate the station sign-off for its own character.
4. Reserve soup for 12 tokens. At the canteen, switch to the serving desk and check the ticket number before confirming pickup. A cancelled reservation restores both stock and balance. The parent sees the transactions and 18 tokens left after pickup.
5. Issue a replacement pass to disconnect the old device. Try opening the first QR link again. At checkout the active pass stops working.

![Parent registration using only preset profiles](docs/registration.webp)

<p align="center"><img src="docs/work.webp" width="29%" alt="Phone work card"><img src="docs/lunch.webp" width="29%" alt="Lunch menu with token prices"><img src="docs/ticket.webp" width="29%" alt="Pickup number for the serving desk"></p>

## Try the city game

1. Start with Sparrow at the university. Take a work card, open the station and confirm arrival.
2. Solve the first question, give notice, then answer the second question. A correct answer advances city time for everyone. Sign the voucher at the station and redeem it at the bank.
3. Spend 12 tokens at the cinema, vote at town hall and approve the leading proposal in the organiser view. A new landmark appears on the map. The diploma also opens the newspaper job.
4. Open the projector board from the organiser view and leave it in a second window of the same browser profile. Adjust a capacity and watch the board change. Print six cut-out cards on A4 or export vouchers and the activity log as CSV.

## Settle the day

Select the balance on the city map to open the statement. **My day** on a linked phone and the parent view use the same calculation, scoped to one card. A pending voucher remains separate until the bank pays it. A meal initially appears under reservations. Once collected, it moves to meals at no extra charge. Cancelling restores the balance. Each stage of the work card stays visible until payout.

In **Organiser**, choose a row under **Waiting for help**. The first demo voucher is due at 09:00. Enter opens the right bank action, with no transfer of tokens until confirmed. **Back to queue** returns focus to the same entry or to the queue heading once settled. A pending shift, voucher or meal keeps checkout unavailable. The registry explains what to finish. Desk staff can use this queue to find meal tickets and departures in the next 30 simulated minutes.

## How it works

The browser sends commands such as `["start",0]`. It cannot set a balance, a timestamp or a completed shift. A pure reducer in [rules.js](rules.js) enforces prerequisites, quiz answers, occupancy and voucher ownership. Each shift needs two tasks, 30 minutes of work and 15 minutes of notice. The last valid claim is at exactly 30 simulated minutes after signing. The hourly gross is 80 tokens. A 30-minute shift produces 30 net and 10 tax. Only redeemed vouchers contribute to city income.

[service.js](service.js) checks a revision and commits a conditional SQL update. Parallel writes based on the same revision cannot spend or redeem twice. Conflicts return HTTP 409 with the newer state. A BroadcastChannel asks sibling tabs to re-read the server, without carrying balances or game data. Local Node and the portfolio's Cloudflare D1 route share this reducer and service.

[web/art.js](web/art.js) draws the town with SVG primitives and a seeded layout. There is also a keyboard-operable list, a reduced-motion version of the short film and a print stylesheet.

## One pass, two devices

The host browser keeps a random day key in local storage. [visits.js](visits.js) derives a single-use invitation. The QR symbol is rendered in the browser with [uqr](https://github.com/unjs/uqr). Its URL fragment contains a random-looking 128-bit code, never a name, document or host key. The phone strips the fragment from the address, then pairs over the same API with a separate session key. Reloading the tab resumes the session. A second device cannot replay a consumed invitation.

Invitations expire after **15 real minutes** regardless of the city clock. Reissue and checkout revoke the previous pass. The server filters responses and commands by role. A child receives its own record, public vacancies and remaining food counts. The host can simulate the other roles and export three CSV reports. There is no staff authentication in this demonstration.

[visits.sql](visits.sql) indexes registrations, invitation and device digests, and meal receipts by bounded day and card slots. A conditional update and its related rows share one SQLite transaction or D1 batch. Each secondary write checks the revision and the winning write’s random marker. This keeps simultaneous joins, pickups and refunds consistent. Both versions use the same command rules. See the [race and rollback tests](tests/visits.test.mjs).

## Run locally

Use Node.js 24 or newer.

```sh
npm ci
npm test
npm start
```

Open [Slovak](http://127.0.0.1:4181/) or [English](http://127.0.0.1:4181/?lang=en). The server binds to loopback and stores a local SQLite database in the ignored `local/` directory. Set `PORT` to change the port. Tests use an in-memory database, including a real HTTP race between 18 claims, capacity contention, malformed streams, expiry and token accounting.

To run the optional [browser test](tests/phone.mjs), install Chromium with `npx playwright install chromium` and run `npm run test:browser`. Set `CHANNEL=msedge` to use an installed Edge browser. The test decodes rendered QR pixels and opens a second browser context. Localhost is only reachable on the same computer. Use the hosted demo to scan from a physical phone.

## Checks on 18 December 2026

- `CHANNEL=msedge node --test tests/*.test.mjs tests/phone.mjs` passed 25 tests locally on Node 24, including the rendered QR between isolated browser contexts. The tests cover the inclusive expiry boundary, ownership, phone and desk totals, refunds, queue ordering and keyboard focus after returning from the bank.
- Additional local Edge checks covered English and Slovak layouts from 288 to 1366 CSS pixels. A sample of seven screens at four widths had no axe-core violations in the applied WCAG A/AA and best-practice rules after making the activity list keyboard-scrollable. This sample is not a full accessibility audit.
- [GOV.UK check answers](https://design-system.service.gov.uk/patterns/check-answers/) and [confirmation pages](https://design-system.service.gov.uk/patterns/confirmation-pages/) informed the review, receipt and follow-up actions. Both were consulted on 18 December 2026.

## Design and type

The palette and typography refer to the [City of Trnava design manual, pp. 14–19](https://www.trnava.sk/content/files/podstr/Dizajn_Manual_TT_2025.pdf#page=14), consulted on 12 December 2026. The interface uses royal blue and gold with original illustrations and navigation. This is an independent portfolio study with no municipal endorsement or official city mark.

Self-hosted [Work Sans](https://fontsource.org/fonts/work-sans) ([SIL OFL](web/Work-Sans-OFL.txt)) in Latin and Latin Extended WOFF2 subsets from Fontsource 5.3.1.

## Scope

The [city’s 2026 miniTrnava rules](https://www.trnava.sk/stranka/minitrnava) describe on-site registration, work, a bank and a local currency. The [12 October 2026 city announcement](https://www.trnava.sk/aktualita/15441/smartlab-ucm-trnava-predstavuje-svoje-projekty-na-novom-webe) and [SmartLab project description](https://smartlab.fpvucm.sk/projekty/portl-minitrnava) discuss a portal for registration, organisation and parent access. Sources consulted on 12 December 2026. A second reading on 18 December 2026 of the municipal rules and the project description informed the separation of actual event rules and simulated actions. The event rules for 2026 say that advance registration was unnecessary and meals were not prepared on site. They describe the 80-token hourly wage, 25% city tax and 30-minute voucher window. No source used here confirms a real VšZP upload or a QR-based meal scheme.

On 19 December 2026 the city pages remained accessible. The SmartLab link timed out during the follow-up check. The city's announcement above also describes the planned registration and parent features.

This separate portfolio study has **no affiliation with the organisers, SmartLab or any insurer**. The QR flow, sample card check, proposed meals, illustrations, prices, ballot, station exercises and common 15-minute clock are design choices for this simulation. The closing period gives automatic notice. This app cannot register someone at the real event, process a document or contact a public service.

Only the six preset animal cards can take part. Each anonymous game expires 24 hours after the last write. Expired slots can then be overwritten. No participant names, free-form messages, real payments, analytics or accounts.

Part of Ivan Beneda’s December 2026 portfolio, developed with AI assistance.
