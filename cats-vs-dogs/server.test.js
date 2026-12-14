const assert = require('assert');
const http = require('http');
const app = require('./server');

function request(server, method, path) {
  return new Promise((resolve, reject) => {
    const { port } = server.address();
    const req = http.request({ hostname: '127.0.0.1', port, path, method }, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  const server = app.listen(0);
  try {
    const health = await request(server, 'GET', '/health');
    assert.strictEqual(health.status, 200, 'GET /health should return 200');
    const healthJson = JSON.parse(health.body);
    assert.strictEqual(healthJson.status, 'ok', 'Health status should be ok');

    const home = await request(server, 'GET', '/');
    assert.strictEqual(home.status, 200, 'GET / should return 200');
    assert.ok(home.body.includes('Cats vs Dogs'), 'Home page should include title');

    const vote = await request(server, 'POST', '/vote/cats');
    assert.strictEqual(vote.status, 200, 'POST /vote/cats should return 200');
    const voteJson = JSON.parse(vote.body);
    assert.strictEqual(voteJson.cats, 1, 'Cats vote count should increment to 1');

    const metrics = await request(server, 'GET', '/metrics');
    assert.strictEqual(metrics.status, 200, 'GET /metrics should return 200');
    assert.ok(metrics.body.includes('cats_vs_dogs_votes_total'), 'Metrics should include custom vote counter');

    console.log('All tests passed!');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});

