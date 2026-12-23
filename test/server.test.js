const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { handler } = require('../src/server');

function respond(url) {
  const response = {
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
    },
    end(body) {
      this.body = body;
    },
  };
  handler({ url }, response);
  return response;
}

const EXPECTED_SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

function assertSecurityHeaders(headers) {
  for (const [name, value] of Object.entries(EXPECTED_SECURITY_HEADERS)) {
    assert.strictEqual(headers[name], value, `${name} header`);
  }
}

describe('HTTP handler', () => {
  it('sends security headers on success and every error response', () => {
    for (const [url, status] of [
      ['/?id=a&balance=10', 200],
      ['/?balance=abc', 400],
      ['http://[', 400],
      [`/?balance=${encodeURIComponent(Number.MAX_VALUE)}`, 400],
    ]) {
      const response = respond(url);
      assert.strictEqual(response.status, status, url);
      assertSecurityHeaders(response.headers);
    }
  });

  it('projects the balance with a 2% annual interest rate', () => {
    const response = respond('/?id=a&balance=1000');
    assert.strictEqual(response.status, 200);
    assert.match(response.body, /&quot;annualInterest&quot;:&quot;\$20\.00&quot;/);
    assert.match(response.body, /&quot;projectedBalance&quot;:&quot;\$1020\.00&quot;/);
  });

  it('escapes user-provided account IDs in the HTML response', () => {
    const response = {
      writeHead() {},
      end(body) {
        this.body = body;
      },
    };

    handler({ url: '/?id=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E' }, response);

    assert.doesNotMatch(response.body, /<img/);
    assert.match(response.body, /Account &lt;img src=x onerror=alert\(1\)&gt;/);
    assert.match(response.body, /&quot;accountHolder&quot;:&quot;&lt;img src=x onerror=alert\(1\)&gt;&quot;/);
  });

  it('escapes single quotes in user-provided account IDs', () => {
    const response = {
      writeHead() {},
      end(body) {
        this.body = body;
      },
    };

    handler({ url: "/?id=x'%20onmouseover%3D'alert(1)" }, response);

    assert.doesNotMatch(response.body, /'/);
    assert.match(response.body, /Account x&#39; onmouseover=&#39;alert\(1\)<\/h1>/);
    assert.match(response.body, /&quot;accountHolder&quot;:&quot;x&#39; onmouseover=&#39;alert\(1\)&quot;/);
  });

  it('preserves the missing-balance default and accepts valid numeric balances', () => {
    for (const url of ['/', '/?balance=0', '/?balance=100.25']) {
      const response = respond(url);
      assert.strictEqual(response.status, 200);
      assert.strictEqual(response.headers['Content-Type'], 'text/html; charset=utf-8');
      assert.strictEqual(response.headers['Cache-Control'], 'no-store');
      assert.match(response.body, url.includes('100.25') ? /\$100\.25/ : /\$0\.00/);
    }
  });

  it('returns 400 for malformed, negative, or non-finite balances', () => {
    for (const balance of ['', ' ', 'abc', 'NaN', 'Infinity', '-Infinity', '-1', '1e309']) {
      const response = respond(`/?balance=${encodeURIComponent(balance)}`);
      assert.strictEqual(response.status, 400);
      assert.strictEqual(response.headers['Content-Type'], 'text/plain; charset=utf-8');
      assert.strictEqual(response.headers['Cache-Control'], 'no-store');
      assert.strictEqual(response.body, 'Invalid balance');
    }
  });

  it('returns 400 when the projected balance overflows', () => {
    const response = respond(`/?balance=${encodeURIComponent(Number.MAX_VALUE)}`);
    assert.strictEqual(response.status, 400);
    assert.strictEqual(response.headers['Cache-Control'], 'no-store');
    assert.strictEqual(response.body, 'Balance exceeds the supported numeric range');
  });

  it('returns 400 for malformed URLs', () => {
    const response = respond('http://[');
    assert.strictEqual(response.status, 400);
    assert.strictEqual(response.headers['Cache-Control'], 'no-store');
    assert.strictEqual(response.body, 'Bad Request');
  });

  it('contains unexpected calculation and serialization failures without leaking details', () => {
    for (const fail of [
      () => { throw new Error('private account details'); },
      () => ({ toJSON() { throw new Error('private serialization details'); } }),
    ]) {
      const messages = [];
      const serverModule = { exports: {} };
      let shouldFail = true;
      const serverRequire = (name) => {
        if (name === './account') {
          return { getAccountSummary: (...args) => shouldFail
            ? fail()
            : require('../src/account').getAccountSummary(...args) };
        }
        if (name === 'http') return require('http');
        return require(`../src/${name}`);
      };
      const source = readFileSync(require.resolve('../src/server'), 'utf8');
      runInNewContext(source, {
        require: serverRequire,
        module: serverModule,
        URL,
        RangeError,
        console: { error: (...args) => messages.push(args) },
      });
      const response = {
        writeHead(status, headers) {
          this.status = status;
          this.headers = headers;
        },
        end(body) { this.body = body; },
      };
      assert.doesNotThrow(() => serverModule.exports.handler({ url: '/?id=private&balance=10' }, response));
      assert.strictEqual(response.status, 500);
      assert.strictEqual(response.headers['Content-Type'], 'text/plain; charset=utf-8');
      assertSecurityHeaders(response.headers);
      assert.strictEqual(response.body, 'Internal Server Error');
      assert.deepStrictEqual(messages, [['Account summary calculation failed']]);

      shouldFail = false;
      serverModule.exports.handler({ url: '/?balance=10' }, response);
      assert.strictEqual(response.status, 200);
      assert.strictEqual(response.headers['Cache-Control'], 'no-store');
      assert.match(response.body, /\$10\.00/);
    }
  });
});

describe('server port configuration', () => {
  // Exercise the entry point with a stub listener; do not bind network ports.
  function start(env) {
    let listenedPort;
    const serverModule = { exports: {} };
    const serverRequire = (name) => {
      if (name === 'http') {
        return {
          createServer: () => ({ listen(port) { listenedPort = port; } }),
        };
      }
      return require(`../src/${name}`);
    };
    serverRequire.main = serverModule;
    const source = readFileSync(require.resolve('../src/server'), 'utf8');
    runInNewContext(source, {
      require: serverRequire,
      module: serverModule,
      process: { env },
    });
    return listenedPort;
  }

  it('defaults only absent ports and accepts integer ports including zero', () => {
    assert.strictEqual(start({}), 3000);
    assert.strictEqual(start({ PORT: '0' }), 0);
    assert.strictEqual(start({ PORT: '8080' }), 8080);
    assert.strictEqual(start({ PORT: '65535' }), 65535);
  });

  it('rejects invalid port configuration before listening', () => {
    for (const port of ['', ' ', 'abc', '-1', '1.5', '65536', 'Infinity', '0x50']) {
      assert.throws(() => start({ PORT: port }), /PORT must be an integer between 0 and 65535/);
    }
  });
});
