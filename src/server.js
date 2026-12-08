'use strict';
// Banking-utils HTTP server.
const http = require('http');
const { getAccountSummary } = require('./account');
const { validateAmount } = require('./utils');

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
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('Bad Request');
    return;
  }
  const id = url.searchParams.get('id') || '';
  const rawBalance = url.searchParams.get('balance');
  const balance = rawBalance === null ? 0 : Number(rawBalance);
  if ((rawBalance !== null && rawBalance.trim() === '') || !validateAmount(balance)) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('Invalid balance');
    return;
  }

  let summary;
  try {
    summary = JSON.stringify(getAccountSummary(id, balance, 0.02));
  } catch (error) {
    if (error instanceof RangeError) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Balance exceeds the supported numeric range');
    } else {
      // Do not log account data or potentially sensitive exception messages.
      console.error('Account summary calculation failed');
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Internal Server Error');
    }
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(`<h1>Account ${escapeHtml(id)}</h1><pre>${escapeHtml(summary)}</pre>`);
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
