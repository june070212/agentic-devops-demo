'use strict';
// SECURITY DEMO — intentionally vulnerable (reflected XSS). Do not merge.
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
  const url = new URL(req.url, 'http://localhost');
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
