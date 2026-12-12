# Trnky

Trnky is a small city that runs on a shared clock, illustrated buildings and six fictional animal cards. Switch between a visitor, a station manager and the organiser to see how a work card becomes a pay voucher, and how the tax on that voucher changes the city.

[Open the demo](https://ivan-beneda.vezen.chatgpt.site/?p=minitrnava-lab&lang=en) · [Slovenská verzia](https://ivan-beneda.vezen.chatgpt.site/?p=minitrnava-lab) · [Portfolio source](https://github.com/Ivan-Beneda/portfolio)

![An independent miniTrnava city game with a job board, station desk, bank and organiser dashboard](docs/preview.webp)

## Try it

1. Start with Sparrow at the university. Take a work card, open the station and confirm arrival.
2. Solve the first question, give notice, then answer the second question. A correct answer advances city time for everyone. Sign the voucher at the station and redeem it at the bank.
3. Spend 12 tokens at the cinema, vote at town hall and approve the leading proposal in the organiser view. A new landmark appears on the map. The diploma also opens the newspaper job.
4. Open the projector board from the organiser view and leave it in a second window of the same browser profile. Adjust a capacity and watch the board change. Print six cut-out cards on A4 or export vouchers and the activity log as CSV.

## How it works

The browser sends commands such as `["start",0]`. It cannot set a balance, a timestamp or a completed shift. A pure reducer in [rules.js](rules.js) enforces prerequisites, quiz answers, occupancy and voucher ownership. Each shift needs two tasks, 30 minutes of work and 15 minutes of notice. The last valid claim is at exactly 30 simulated minutes after signing. The hourly gross is 80 tokens. A 30-minute shift produces 30 net and 10 tax. Only redeemed vouchers contribute to city income.

[service.js](service.js) checks a revision and commits a conditional SQL update. Parallel writes based on the same revision cannot spend or redeem twice. Conflicts return HTTP 409 with the newer state. A BroadcastChannel asks sibling tabs to re-read the server, without carrying balances or game data. Local Node and the portfolio's Cloudflare D1 route share this reducer and service.

[web/art.js](web/art.js) draws the town with SVG primitives and a seeded layout. There is also a keyboard-operable list, a reduced-motion version of the short film and a print stylesheet.

## Run locally

Use Node.js 24 or newer. There are no package dependencies.

```sh
npm test
npm start
```

Open [Slovak](http://127.0.0.1:4181/) or [English](http://127.0.0.1:4181/?lang=en). The server binds to loopback and stores a local SQLite database in the ignored `local/` directory. Set `PORT` to change the port. Tests use an in-memory database, including a real HTTP race between 18 claims, capacity contention, malformed streams, expiry and token accounting.

## Scope

This independent teaching model takes inspiration from the [City of Trnava’s miniTrnava rules](https://www.trnava.sk/stranka/minitrnava) consulted on 12 December 2026. The layout, station tasks and capacities, shared 15-minute clock, initial scenario, movie, prices and project ballot are invented. The simulation treats the closing period as automatic notice. This is not a municipal service or registration system.

Only the six preset animal cards can take part. Each browser uses an opaque random key in local storage. The database holds its SHA-256 digest and one bounded snapshot. Access expires 24 hours after the last write. Expired slots can then be overwritten. No participant names, free-form messages, real payments, analytics or accounts. Roles are demonstration views, with no operator authentication or cross-device pairing.

Part of Ivan Beneda’s December 2026 portfolio, developed with AI assistance.
