/* Mengunduh nama desa dan toponim BIG per potongan; potongan yang sudah ada tidak diunduh ulang. */
const fs = require('fs'), path = require('path');
const keluar = process.argv[2];
const DASAR = 'https://geoservices.big.go.id/rbi/rest/services/';
const src = fs.readFileSync('D:/Peta-survey/cari-big.js', 'utf8');
const a = src.indexOf('const RUPA'), b = src.indexOf('\n];', a) + 3;
const RUPA = new Function(src.slice(a, b) + '\nreturn RUPA;')();
const tidur = ms => new Promise(r => setTimeout(r, ms));
async function post(url, isi) {
  for (let coba = 1; ; coba++) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ f: 'json', ...isi }), signal: AbortSignal.timeout(120000) });
      const t = await r.text(), j = JSON.parse(t);
      if (j.error) throw new Error(j.error.message);
      return j;
    } catch (e) { if (coba === 5) throw e; await tidur(3000 * coba); }
  }
}
let byte = 0;
async function sumber(nama, url, outFields, lain, ukuran) {
  const ids = (await post(url, { where: '1=1', returnIdsOnly: true })).objectIds || [];
  ids.sort((x, y) => x - y);
  const potongan = [];
  for (let i = 0; i < ids.length; i += ukuran) potongan.push(ids.slice(i, i + ukuran));
  let berikut = 0, gagal = 0, dapat = 0;
  await Promise.all([0, 1, 2].map(async () => {
    while (berikut < potongan.length) {
      const n = berikut++, berkas = path.join(keluar, `${nama}-${n}.json`);
      try {
        if (!fs.existsSync(berkas)) {
          const j = await post(url, { objectIds: potongan[n].join(','), outFields, returnGeometry: true, outSR: 4326, geometryPrecision: 4, ...lain });
          const t = JSON.stringify(j.features || []);
          fs.writeFileSync(berkas, t);
        }
        const t = fs.readFileSync(berkas, 'utf8');
        byte += t.length; dapat += JSON.parse(t).length;
      } catch (e) { gagal++; console.log('gagal', nama, n, e.message); }
    }
  }));
  console.log(nama, 'diminta', ids.length, 'didapat', dapat, 'potongan gagal', gagal);
}
(async () => {
  await sumber('desa', DASAR + 'BATASWILAYAH/BATAS_DESAKEL_AR/MapServer/0/query', 'OBJECTID,WADMKD,WADMKC,WADMKK,WADMPR', { maxAllowableOffset: 0.01 }, 400);
  let i = 0;
  for (const [layanan, layer, kolom, , skema] of RUPA) {
    const tambahan = { lama: '', sultra: ',NAMA_UNSUR', baru: ',FTYPE', gasetir: ',FTYPE' }[skema];
    try { await sumber(`rupa-${String(i).padStart(2, '0')}`, `${DASAR}${layanan}/MapServer/${layer}/query`, kolom + tambahan, {}, 500); }
    catch (e) { console.log('lapisan gagal', layanan, e.message); }
    i++;
  }
  console.log('total MB', (byte / 1e6).toFixed(1));
})();