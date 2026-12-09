'use strict';
// Banking-utils HTTP server.
const http = require('http');
const { getAccountSummary } = require('./account');
const { validateAmount } = require('./utils');

// Annual interest rate in percent (2 means 2%), as expected by getAccountSummary.
const ANNUAL_INTEREST_RATE_PERCENT = 2;

// Applied to every response. The page has no scripts, styles or frames.
const SECURITY_HEADERS = Object.freeze({
  'Content-Security-Policy': "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
});

function send(res, status, contentType, body) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': contentType });
  res.end(body);
}

function sendText(res, status, body) {
  send(res, status, 'text/plain; charset=utf-8', body);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function handler(req, res) {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    sendText(res, 400, 'Bad Request');
    return;
  }
  const id = url.searchParams.get('id') || '';
  const rawBalance = url.searchParams.get('balance');
  const balance = rawBalance === null ? 0 : Number(rawBalance);
  if ((rawBalance !== null && rawBalance.trim() === '') || !validateAmount(balance)) {
    sendText(res, 400, 'Invalid balance');
    return;
  }

  let summary;
  try {
    summary = JSON.stringify(getAccountSummary(id, balance, ANNUAL_INTEREST_RATE_PERCENT));
  } catch (error) {
    if (error instanceof RangeError) {
      sendText(res, 400, 'Balance exceeds the supported numeric range');
    } else {
      // Do not log account data or potentially sensitive exception messages.
      console.error('Account summary calculation failed');
      sendText(res, 500, 'Internal Server Error');
    }
    return;
  }
  send(res, 200, 'text/html; charset=utf-8',
    `<h1>Account ${escapeHtml(id)}</h1><pre>${escapeHtml(summary)}</pre>`);
}

if (require.main === module) {
  const rawPort = process.env.PORT;
  const port = rawPort === undefined ? 3000 : Number(rawPort);
  if ((rawPort !== undefined && !/^\d+$/.test(rawPort)) ||
      !Number.isInteger(port) || port < 0 || port > 65535) {
    throw new RangeError('PORT must be an integer between 0 and 65535');
  }
  http.createServer(handler).listen(port);
}

module.exports = { handler };
