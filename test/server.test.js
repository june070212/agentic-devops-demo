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
});
