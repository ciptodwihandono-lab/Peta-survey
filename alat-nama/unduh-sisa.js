/* Melengkapi dua lapisan gasetir: potongan yang ditolak server dipecah dua sampai lolos. */
const fs = require('fs'), path = require('path');
const keluar = process.argv[2];
async function post(url, isi) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ f: 'json', ...isi }), signal: AbortSignal.timeout(30000) });
  const j = JSON.parse(await r.text());
  if (j.error) throw new Error(j.error.message);
  return j;
}
const hilang = [];
async function ambil(url, ids) {
  for (let coba = 0; coba < 2; coba++) {
    try { return (await post(url, { objectIds: ids.join(','), outFields: 'NAMMAP,FTYPE', returnGeometry: true, outSR: 4326, geometryPrecision: 4 })).features || []; } catch (e) { /* coba lagi */ }
  }
  if (ids.length === 1) { hilang.push(ids[0]); return []; }
  const t = ids.length >> 1;
  return [...await ambil(url, ids.slice(0, t)), ...await ambil(url, ids.slice(t))];
}
(async () => {
  for (const [nama, n] of [['rupa-19', 1], ['rupa-20', 2]]) {
    const url = `https://geoservices.big.go.id/rbi/rest/services/TOPONIMI/Gasetir_RI_2023_Penetapan_${n}/MapServer/0/query`;
    const ids = (await post(url, { where: '1=1', returnIdsOnly: true })).objectIds.sort((a, b) => a - b);
    let dapat = 0;
    for (let i = 0, k = 0; i < ids.length; i += 500, k++) {
      const berkas = path.join(keluar, `${nama}-${k}.json`);
      if (!fs.existsSync(berkas)) fs.writeFileSync(berkas, JSON.stringify(await ambil(url, ids.slice(i, i + 500))));
      dapat += JSON.parse(fs.readFileSync(berkas, 'utf8')).length;
    }
    console.log(nama, 'diminta', ids.length, 'didapat', dapat);
  }
  console.log('tidak bisa diambil:', hilang.length);
})();