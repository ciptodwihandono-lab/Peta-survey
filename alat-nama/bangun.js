/* Menyusun data-nama/ dari unduhan BIG (folder big) dan GeoNames (ID.txt). Pakai: node bangun.js <big> <ID.txt> <keluaran> <versi> */
const fs = require('fs'), path = require('path');
const [dirBig, berkasGeo, keluar, versi] = process.argv.slice(2);
const rapat = s => String(s || '').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
const rapi = s => {
  let t = String(s || '').replace(/[|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[@#\s]+/, '');
  if (t && t === t.toUpperCase() && /\p{L}{3}/u.test(t)) t = t.toLowerCase().replace(/(^|[\s\-(/.])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  return t;
};
const rapiWil = s => { const t = rapi(s); return /^(\p{L} )+\p{L}$/u.test(t) ? t.replace(/ /g, '') : t; };
const baca = awalan => fs.readdirSync(dirBig).filter(f => f.startsWith(awalan)).sort().flatMap(f => JSON.parse(fs.readFileSync(path.join(dirBig, f), 'utf8')));

/* Desa: titik tengah bidang terbesar, dan bidangnya untuk menentukan wilayah titik lain. */
const SEL = 0.25, kisi = new Map();
const desa = [];
for (const f of baca('desa-')) {
  const a = f.attributes, rings = f.geometry && f.geometry.rings;
  if (!rings || !rapi(a.WADMKD)) continue;
  let terbaik = null, x0 = 180, x1 = -180, y0 = 90, y1 = -90;
  for (const r of rings) {
    let luas = 0, x = 0, y = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const c = r[j][0] * r[i][1] - r[i][0] * r[j][1]; luas += c; x += (r[j][0] + r[i][0]) * c; y += (r[j][1] + r[i][1]) * c;
      x0 = Math.min(x0, r[i][0]); x1 = Math.max(x1, r[i][0]); y0 = Math.min(y0, r[i][1]); y1 = Math.max(y1, r[i][1]);
    }
    if (!terbaik || Math.abs(luas) > Math.abs(terbaik.luas)) terbaik = { luas, x: x / (3 * luas), y: y / (3 * luas), p: r[0] };
  }
  let { x, y } = terbaik;
  if (!(x >= x0 && x <= x1 && y >= y0 && y <= y1)) [x, y] = terbaik.p;
  const d = { nama: rapi(a.WADMKD), oid: a.OBJECTID, lat: y, lon: x, wil: [rapiWil(a.WADMKC), rapiWil(a.WADMKK), rapiWil(a.WADMPR)], rings };
  const i = desa.push(d) - 1;
  for (let cx = Math.floor(x0 / SEL); cx <= Math.floor(x1 / SEL); cx++) for (let cy = Math.floor(y0 / SEL); cy <= Math.floor(y1 / SEL); cy++) {
    const k = cx + ',' + cy; if (!kisi.has(k)) kisi.set(k, []); kisi.get(k).push(i);
  }
}
const didalam = (rings, x, y) => { let d = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) d = !d; return d; };
/* Wilayah suatu titik: desa yang memuatnya; di laut dekat pantai, desa terdekat. */
function wilayahDi(x, y) {
  const cx = Math.floor(x / SEL), cy = Math.floor(y / SEL);
  for (const i of kisi.get(cx + ',' + cy) || []) if (didalam(desa[i].rings, x, y)) return desa[i].wil;
  let dekat = null, jarak = 0.25;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of kisi.get((cx + a) + ',' + (cy + b)) || []) {
    for (const r of desa[i].rings) for (const p of r) { const j = Math.hypot(p[0] - x, p[1] - y); if (j < jarak) { jarak = j; dekat = desa[i].wil; } }
  }
  return dekat || ['', '', ''];
}

const jenis = [''], nomorJenis = new Map([['', 0]]);
const kodeJenis = t => { t = rapi(t); if (!nomorJenis.has(t)) { nomorJenis.set(t, jenis.length); jenis.push(t); } return nomorJenis.get(t); };
const ada = new Map();
/* Nama yang sama dalam jarak ±500 m dianggap satu tempat. */
function baru(nama, x, y) {
  const k = rapat(nama); if (k.length < 2) return false;
  const l = ada.get(k) || [];
  if (l.some(([a, b]) => Math.abs(a - x) < 0.005 && Math.abs(b - y) < 0.005)) return false;
  l.push([x, y]); ada.set(k, l); return true;
}
const titik = [];
function tambah(nama, x, y, t) {
  if (!(x > 90 && x < 145 && y > -12 && y < 8) || !baru(nama, x, y)) return false;
  titik.push({ nama, lat: y, lon: x, wil: wilayahDi(x, y), kode: t ? kodeJenis(t) : 0 });
  return true;
}
const hitung = { desa: desa.length, rupabumi: 0, geonames: 0 };
for (const f of baca('rupa-')) {
  const a = f.attributes, g = f.geometry || {};
  let x = g.x, y = g.y;
  if (x === undefined) { const bagian = g.rings || g.paths; if (bagian && bagian[0]) [x, y] = bagian[0][0]; else if (g.points) [x, y] = g.points[0]; }
  const nama = rapi(a.TOPONIM || a.NAMOBJ || a.NAMMAP);
  let t = a.FTYPE || a.NAMA_UNSUR || '';
  if (typeof t !== 'string' || /^\d*$/.test(t.trim())) t = '';
  if (tambah(nama, x, y, t)) hitung.rupabumi++;
}
const KODE = { PPL: 'Permukiman', PPLA: 'Permukiman', PPLA2: 'Permukiman', PPLA3: 'Permukiman', PPLA4: 'Permukiman', PPLC: 'Kota', PPLL: 'Permukiman', PPLX: 'Bagian permukiman', PPLQ: 'Bekas permukiman', STM: 'Sungai', STMI: 'Sungai musiman', STMM: 'Muara sungai', STMC: 'Pertemuan sungai', STMD: 'Anak sungai', STMX: 'Bagian sungai', LK: 'Danau', BAY: 'Teluk', COVE: 'Teluk kecil', RF: 'Terumbu karang', CNL: 'Kanal', DTCH: 'Parit', DTCHI: 'Parit irigasi', SHOL: 'Gosong', ESTY: 'Muara', STRT: 'Selat', RSV: 'Waduk', WTLD: 'Rawa', MRSH: 'Rawa', SWMP: 'Rawa', FLLS: 'Air terjun', SPNG: 'Mata air', CHNM: 'Alur laut', PND: 'Kolam', CRKT: 'Sungai pasang surut', RDST: 'Perairan labuh', MT: 'Gunung', MTS: 'Pegunungan', HLL: 'Bukit', HLLS: 'Perbukitan', PK: 'Puncak', VLC: 'Gunung api', ISL: 'Pulau', ISLS: 'Kepulauan', ISLET: 'Pulau kecil', PT: 'Tanjung', CAPE: 'Tanjung', BCH: 'Pantai', PEN: 'Semenanjung', RDGE: 'Punggung bukit', SPUR: 'Punggung bukit', RK: 'Batu karang', RKS: 'Batu karang', SLP: 'Lereng', FRST: 'Hutan', PRK: 'Taman', RESN: 'Kawasan konservasi', RESF: 'Kawasan konservasi', RESW: 'Kawasan konservasi', LCTY: 'Tempat', HTL: 'Hotel', DAM: 'Bendungan', AIRP: 'Bandara', AIRF: 'Lapangan terbang', EST: 'Perkebunan', RSTN: 'Stasiun', RSTP: 'Perhentian kereta', CAVE: 'Gua', SCH: 'Sekolah', TMPL: 'Candi atau kuil', LTHSE: 'Mercusuar', UNIV: 'Universitas', MSQE: 'Masjid', CH: 'Gereja', HSP: 'Rumah sakit', CMPQ: 'Kompleks' };
const KELAS = { P: 'Permukiman', H: 'Perairan', T: 'Bentang alam', S: 'Fasilitas', L: 'Kawasan', V: 'Vegetasi', R: 'Jalan', U: 'Bawah laut' };
for (const b of fs.readFileSync(berkasGeo, 'utf8').split('\n')) {
  const f = b.split('\t');
  if (f.length < 8 || f[6] === 'A') continue;
  if (tambah(rapi(f[1]), +f[5], +f[4], KODE[f[7]] || KELAS[f[6]] || 'Tempat')) hitung.geonames++;
}

/* Kelompok per kecamatan, lalu dibagi delapan berkas. */
const kelompok = new Map();
const masuk = (w, e) => { const k = w.join('|'); if (!kelompok.has(k)) kelompok.set(k, []); kelompok.get(k).push(e); };
for (const d of desa) masuk(d.wil, { nama: d.nama, lat: d.lat, lon: d.lon, kode: '#' + d.oid });
for (const t of titik) masuk(t.wil, { nama: t.nama, lat: t.lat, lon: t.lon, kode: t.kode || '' });
const blok = [...kelompok.keys()].sort().map(k => {
  const l = kelompok.get(k), lat0 = Math.round(l[0].lat * 1e4), lon0 = Math.round(l[0].lon * 1e4);
  return `@${k}|${lat0}|${lon0}\n` + l.map(e => `${e.nama}|${Math.round(e.lat * 1e4) - lat0}|${Math.round(e.lon * 1e4) - lon0}${e.kode === '' ? '' : '|' + e.kode}`).join('\n') + '\n';
});
fs.mkdirSync(keluar, { recursive: true });
const total = blok.reduce((s, b) => s + b.length, 0), BAGIAN = 8, bagian = [];
let isi = '', lewat = 0;
for (const b of blok) {
  isi += b; lewat += b.length;
  if (lewat >= total * (bagian.length + 1) / BAGIAN || lewat === total) {
    const n = `bagian-${bagian.length + 1}.txt`; fs.writeFileSync(path.join(keluar, n), isi); bagian.push(n); isi = '';
  }
}
fs.writeFileSync(path.join(keluar, 'daftar.json'), JSON.stringify({ versi, bagian, jumlah: hitung, sumber: 'BIG (geoservices.big.go.id) dan GeoNames (geonames.org, CC BY 4.0)', jenis }));
const zlib = require('zlib');
const gz = bagian.reduce((s, n) => s + zlib.gzipSync(fs.readFileSync(path.join(keluar, n))).length, 0);
console.log(JSON.stringify({ hitung, bagian: bagian.length, MB: +(total / 1e6).toFixed(1), gzipMB: +(gz / 1e6).toFixed(1), jenis: jenis.length, wilayah: kelompok.size, tanpaWilayah: (kelompok.get('||') || []).length }));