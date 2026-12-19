/* Server lokal paket Peta Offline (Node, tanpa pustaka tambahan).
   Menyajikan folder "situs" di http://localhost:8765/ , hanya dari komputer ini (127.0.0.1).
   Tidak ada koneksi keluar: semua berkas dibaca dari disk. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = +process.env.PETA_PORT || 8765;
const ROOT = path.resolve(__dirname, '..', 'situs');
const TIPE = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.geojson': 'application/geo+json', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.bin': 'application/octet-stream', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

function kirim(res, kode, isi, tipe) { res.writeHead(kode, { 'Content-Type': tipe || 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(isi); }

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return kirim(res, 405, 'Metode tidak diizinkan');
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { return kirim(res, 400, 'Alamat tidak valid'); }
  if (url === '/__ping') return kirim(res, 200, 'peta-offline');
  if (url.includes('\0')) return kirim(res, 400, 'Alamat tidak valid');
  let berkas = path.resolve(ROOT, '.' + url);
  if (berkas !== ROOT && !berkas.startsWith(ROOT + path.sep)) return kirim(res, 403, 'Ditolak');
  fs.stat(berkas, (err, st) => {
    if (!err && st.isDirectory()) {
      if (!url.endsWith('/')) { res.writeHead(301, { Location: url + '/' }); return res.end(); }
      berkas = path.join(berkas, 'index.html');
    }
    fs.stat(berkas, (e2, s2) => {
      if (e2 || !s2.isFile()) return kirim(res, 404, 'Tidak ditemukan: ' + url);
      const tipe = TIPE[path.extname(berkas).toLowerCase()] || 'application/octet-stream';
      const h = { 'Content-Type': tipe, 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' };
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (m && (m[1] || m[2])) {
        let a = m[1] === '' ? Math.max(0, s2.size - +m[2]) : +m[1], b = m[1] === '' || m[2] === '' ? s2.size - 1 : Math.min(+m[2], s2.size - 1);
        if (a > b || a >= s2.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + s2.size }); return res.end(); }
        res.writeHead(206, Object.assign(h, { 'Content-Range': `bytes ${a}-${b}/${s2.size}`, 'Content-Length': b - a + 1 }));
        return req.method === 'HEAD' ? res.end() : fs.createReadStream(berkas, { start: a, end: b }).pipe(res);
      }
      res.writeHead(200, Object.assign(h, { 'Content-Length': s2.size }));
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(berkas).on('error', () => res.destroy()).pipe(res);
    });
  });
});

function bukaBrowser(alamat) { if (process.env.PETA_TANPA_BROWSER || process.argv.includes('--tanpa-browser')) return; exec(`start "" "${alamat}"`); }

server.on('error', err => {
  if (err.code !== 'EADDRINUSE') { console.error('Server gagal: ' + err.message); process.exit(1); }
  // Port terpakai: bila itu Peta Offline yang sudah berjalan, cukup buka browser.
  http.get({ host: '127.0.0.1', port: PORT, path: '/__ping', timeout: 1500 }, r => {
    let d = ''; r.on('data', c => d += c); r.on('end', () => {
      if (d === 'peta-offline') { console.log(`Peta Offline sudah berjalan di http://localhost:${PORT}/`); bukaBrowser(`http://localhost:${PORT}/`); setTimeout(() => process.exit(0), 500); }
      else { console.error(`Port ${PORT} dipakai program lain. Tutup program itu, atau jalankan dengan port lain: set PETA_PORT=8766`); process.exit(1); }
    });
  }).on('error', () => { console.error(`Port ${PORT} sedang dipakai. Coba: set PETA_PORT=8766`); process.exit(1); });
});

if (!fs.existsSync(ROOT)) { console.error('Folder "situs" tidak ditemukan: ' + ROOT); process.exit(1); }
server.listen(PORT, '127.0.0.1', () => {
  const a = `http://localhost:${PORT}/`;
  console.log('=========================================');
  console.log(' Peta Offline berjalan:  ' + a);
  console.log(' Tutup jendela ini untuk menghentikan.');
  console.log('=========================================');
  bukaBrowser(a);
});
