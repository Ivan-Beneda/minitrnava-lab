import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { endpoint } from './service.js';

const files = {
  'uqr.js': 'text/javascript',
  'family.js': 'text/javascript',
  'student.js': 'text/javascript',
  'entry.js': 'text/javascript',
  'portal.css': 'text/css;charset=utf-8',
  'work-sans-latin-wght-normal.woff2': 'font/woff2',
  'work-sans-latin-ext-wght-normal.woff2': 'font/woff2',
  'Work-Sans-OFL.txt': 'text/plain;charset=utf-8',
  'index.html': 'text/html;charset=utf-8',
  'style.css': 'text/css;charset=utf-8',
  'app.js': 'text/javascript',
  'data.js': 'text/javascript',
  'art.js': 'text/javascript',
  'client.js': 'text/javascript',
};
export async function makeDesk(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout=3500; PRAGMA journal_mode=WAL');
  db.exec(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
  db.exec(await readFile(new URL('./visits.sql', import.meta.url), 'utf8'));
  const binding = {
    batch(statements) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map((stmt) => ({ results: stmt.all() }));
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    prepare(sql) {
      return {
        bind(...params) {
          return {
            first: () => db.prepare(sql).get(...params) ?? null,
            all: () => db.prepare(sql).all(...params),
          };
        },
      };
    },
  };
  const server = createServer(async (req, res) => {
    const error = (status) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'request' }));
    };
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    try {
      const path = (req.url || '/').split('?')[0];
      if (path === '/api/trnky') {
        if (req.method !== 'POST') return error(405);
        const chunks = [];
        let bytes = 0;
        for await (const part of req) {
          bytes += part.length;
          if (bytes > 1024) return error(413);
          chunks.push(part);
        }
        const action = new Request('http://127.0.0.1' + path, {
          method: 'POST',
          headers: req.headers,
          body: Buffer.concat(chunks),
        });
        const reply = await endpoint(action, binding);
        res.writeHead(reply.status, Object.fromEntries(reply.headers));
        res.end(await reply.text());
        return;
      }
      const file = path === '/' ? 'index.html' : path.slice(1);
      if (!['GET', 'HEAD'].includes(req.method) || !Object.hasOwn(files, file)) return error(404);
      const content = await readFile(
        file === 'uqr.js'
          ? new URL(import.meta.resolve('uqr'))
          : new URL('./web/' + file, import.meta.url)
      );
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"
      );
      res.setHeader('Content-Type', files[file]);
      res.end(content);
    } catch {
      error(400);
    }
  });
  server.once('close', () => db.close());
  return server;
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await mkdir(new URL('./local/', import.meta.url), { recursive: true });
  const server = await makeDesk(new URL('./local/minitrnava-lab.sqlite', import.meta.url));
  const port = Number(process.env.PORT || 4181);
  server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'));
}
