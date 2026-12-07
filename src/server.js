'use strict';
// Banking-utils HTTP server.
const http = require('http');
const { getAccountSummary } = require('./account');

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
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }
  const id = url.searchParams.get('id') || '';
  const balance = Number(url.searchParams.get('balance')) || 0;
  const summary = JSON.stringify(getAccountSummary(id, balance, 0.02));
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<h1>Account ${escapeHtml(id)}</h1><pre>${escapeHtml(summary)}</pre>`);
}

if (require.main === module) {
  http.createServer(handler).listen(Number(process.env.PORT) || 3000);
}

module.exports = { handler };
