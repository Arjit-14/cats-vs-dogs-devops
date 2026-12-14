const express = require('express');
const os = require('os');
const client = require('prom-client');

const app = express();
const PORT = process.env.PORT || 3000;
const APP_VERSION = process.env.APP_VERSION || 'v1.0';
const APP_ENV = process.env.APP_ENV || 'development';
const APP_MESSAGE = process.env.APP_MESSAGE || 'Vote for your favorite pet!';
const DB_USER = process.env.DB_USER || '';
const DB_PASSWORD = process.env.DB_PASSWORD || '';

// Prometheus metrics setup
const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestsTotal = new client.Counter({
  name: 'cats_vs_dogs_http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

const votesTotal = new client.Counter({
  name: 'cats_vs_dogs_votes_total',
  help: 'Total votes cast for cats or dogs',
  labelNames: ['choice'],
  registers: [register],
});

const votes = { cats: 0, dogs: 0 };

app.use(express.json());
app.use((req, res, next) => {
  res.on('finish', () => {
    if (req.path !== '/metrics') {
      httpRequestsTotal.inc({
        method: req.method,
        route: req.path,
        status: res.statusCode,
      });
    }
  });
  next();
});

app.get('/', (req, res) => {
  const isV2 = APP_VERSION.startsWith('v2');
  const bgGradient = isV2
    ? 'linear-gradient(135deg, #0f766e 0%, #1e3a8a 100%)'
    : 'linear-gradient(135deg, #1d4ed8 0%, #4338ca 100%)';
  const badgeColor = isV2 ? '#10b981' : '#3b82f6';
  const dbStatus = DB_USER && DB_PASSWORD ? `Connected (user: ${DB_USER})` : 'Not Configured';

  const total = votes.cats + votes.dogs;
  const catPct = total === 0 ? 50 : Math.round((votes.cats / total) * 100);
  const dogPct = total === 0 ? 50 : 100 - catPct;

  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cats vs Dogs (${APP_VERSION})</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', system-ui, sans-serif; }
    body {
      min-height: 100vh;
      background: ${bgGradient};
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 20px;
      padding: 36px;
      max-width: 680px;
      width: 100%;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
      text-align: center;
    }
    .badge {
      display: inline-block;
      background: ${badgeColor};
      color: #fff;
      font-weight: 700;
      font-size: 0.85rem;
      padding: 6px 14px;
      border-radius: 999px;
      margin-bottom: 14px;
      letter-spacing: 0.5px;
    }
    h1 { font-size: 2.3rem; margin-bottom: 8px; }
    .subtitle { color: #cbd5e1; margin-bottom: 28px; font-size: 1.05rem; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 26px; }
    .pet-box {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 16px;
      padding: 24px 18px;
    }
    .emoji { font-size: 3.4rem; margin-bottom: 10px; }
    .count { font-size: 2rem; font-weight: 800; margin: 8px 0 16px; }
    button {
      border: none;
      border-radius: 10px;
      padding: 12px 22px;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
      color: #fff;
      width: 100%;
      transition: transform 0.12s ease, opacity 0.12s ease;
    }
    button:hover { transform: translateY(-2px); opacity: 0.94; }
    .cat-btn { background: #f59e0b; }
    .dog-btn { background: #06b6d4; }
    .bar-wrap {
      background: rgba(255, 255, 255, 0.12);
      border-radius: 999px;
      overflow: hidden;
      height: 16px;
      display: flex;
      margin-bottom: 24px;
    }
    .bar-cat { background: #f59e0b; width: ${catPct}%; transition: width 0.3s ease; }
    .bar-dog { background: #06b6d4; width: ${dogPct}%; transition: width 0.3s ease; }
    .meta {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      font-size: 0.82rem;
      color: #cbd5e1;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
      padding-top: 18px;
    }
    .meta div { background: rgba(255,255,255,0.05); padding: 10px; border-radius: 10px; }
    .meta strong { display: block; color: #fff; margin-bottom: 3px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Release ${APP_VERSION} ${isV2 ? '• Rolling Update Active' : '• Initial Release'}</div>
    <h1>Cats vs Dogs</h1>
    <p class="subtitle">${APP_MESSAGE}</p>

    <div class="grid">
      <div class="pet-box">
        <div class="emoji">🐱</div>
        <h2>Cats</h2>
        <div class="count" id="cats-count">${votes.cats}</div>
        <button class="cat-btn" onclick="vote('cats')">Vote Cats</button>
      </div>
      <div class="pet-box">
        <div class="emoji">🐶</div>
        <h2>Dogs</h2>
        <div class="count" id="dogs-count">${votes.dogs}</div>
        <button class="dog-btn" onclick="vote('dogs')">Vote Dogs</button>
      </div>
    </div>

    <div class="bar-wrap">
      <div class="bar-cat" id="bar-cat"></div>
      <div class="bar-dog" id="bar-dog"></div>
    </div>

    <div class="meta">
      <div><strong>Pod Hostname</strong>${os.hostname()}</div>
      <div><strong>Environment</strong>${APP_ENV}</div>
      <div><strong>DB Credential</strong>${dbStatus}</div>
    </div>
  </div>

  <script>
    async function vote(choice) {
      const res = await fetch('/vote/' + choice, { method: 'POST' });
      const data = await res.json();
      document.getElementById('cats-count').textContent = data.cats;
      document.getElementById('dogs-count').textContent = data.dogs;
      const total = data.cats + data.dogs;
      const catPct = total === 0 ? 50 : Math.round((data.cats / total) * 100);
      document.getElementById('bar-cat').style.width = catPct + '%';
      document.getElementById('bar-dog').style.width = (100 - catPct) + '%';
    }
  </script>
</body>
</html>`);
});

app.post('/vote/:choice', (req, res) => {
  const { choice } = req.params;
  if (choice !== 'cats' && choice !== 'dogs') {
    return res.status(400).json({ error: 'Invalid choice. Use cats or dogs.' });
  }
  votes[choice] += 1;
  votesTotal.inc({ choice });
  return res.json(votes);
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    version: APP_VERSION,
    hostname: os.hostname(),
    env: APP_ENV,
  });
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Cats vs Dogs (${APP_VERSION}) listening on port ${PORT}`);
  });
}

module.exports = app;

