const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { handler } = require('../src/server');

describe('HTTP handler', () => {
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
});
