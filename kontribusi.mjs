// Menggambar grafik kontribusi GitHub sebagai animasi: paket data menyusuri kotak dan menyalakannya.
// Pakai: node kontribusi.mjs <username> <file hasil>
import { writeFileSync } from 'node:fs';

const [username, file] = process.argv.slice(2);
const res = await fetch(`https://github.com/users/${username}/contributions`);
if (!res.ok) throw new Error(`GitHub menjawab ${res.status}`);
const html = await res.text();

// Jumlah tiap hari ada di teks tooltip, dihubungkan lewat id kotaknya
const jumlah = new Map([...html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>(No|[\d,]+) contribution/g)].map(m => [m[1], parseInt(m[2].replace(',', '')) || 0]));
const hari = [...html.matchAll(/<td[^>]*data-date="([\d-]+)"[^>]*id="(contribution-day-component-(\d+)-(\d+))"[^>]*data-level="(\d)"/g)]
  .map(([, tanggal, id, baris, kolom, level]) => ({ tanggal, baris: +baris, kolom: +kolom, level: +level, n: jumlah.get(id) }))
  .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
// Kalau GitHub mengubah halamannya, berhenti di sini supaya gambar yang lama tetap dipakai
if (hari.length < 350 || hari.some(h => h.n === undefined)) throw new Error(`Data tidak terbaca: ${hari.length} hari`);

const total = hari.reduce((a, h) => a + h.n, 0);
let runtun = 0;
let terpanjang = 0;
for (const h of hari) terpanjang = Math.max(terpanjang, (runtun = h.n ? runtun + 1 : 0));
const kata = (n, satu) => `${n} ${satu}${n === 1 ? '' : 's'}`;

const WARNA = ['#263041', '#1f62b5', '#3d9bff', '#7dbbff', '#d3e8ff'];
const DURASI = 24; // detik untuk satu putaran
const x = k => 43 + k * 21;
const y = b => 76 + b * 21;

// Jalurnya naik turun per minggu, jadi jarak antar kotak selalu sama
const jalur = [];
for (let k = 0; k <= Math.max(...hari.map(h => h.kolom)); k++) for (let b = 0; b < 7; b++) jalur.push([k, k % 2 ? 6 - b : b]);
const urutan = new Map(jalur.map(([k, b], i) => [`${k} ${b}`, i]));

const kotak = hari.map(({ kolom, baris, level }) => {
  const tunda = ((urutan.get(`${kolom} ${baris}`) / (jalur.length - 1) - 1) * DURASI).toFixed(2);
  return `<rect x="${x(kolom) - 8}" y="${y(baris) - 8}" width="16" height="16" rx="3" fill="${WARNA[0]}"${level ? ` class="n${level}" style="animation-delay:${tunda}s"` : ''}/>`;
});
const d = 'M' + jalur.map(([k, b]) => `${x(k)} ${y(b)}`).join('L');
const paket = [0, 1, 2, 3, 4].map(
  i => `<rect x="-7" y="-7" width="14" height="14" rx="3" fill="#3ddbc4" opacity="${1 - i * 0.18}"><animateMotion dur="${DURASI}s" begin="${(i * 0.07).toFixed(2)}s" repeatCount="indefinite" path="${d}"/></rect>`
);

writeFileSync(
  file,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1180 232" role="img" aria-label="${kata(total, 'contribution')} in the last year, longest streak ${kata(terpanjang, 'day')}">
<style>
text{font:600 19px ui-monospace,Consolas,Menlo,monospace;fill:#fff}
[class]{animation:${DURASI}s linear infinite}
${WARNA.slice(1).map((w, i) => `.n${i + 1}{animation-name:k${i + 1}}@keyframes k${i + 1}{0%{fill:#fff}2%,92%{fill:${w}}98%,100%{fill:${WARNA[0]}}}`).join('\n')}
</style>
<rect width="1180" height="232" rx="14" fill="#111823"/>
<text x="35" y="42"><tspan fill="#3d9bff">$</tspan> ${kata(total, 'contribution')} in the last year</text>
<text x="1145" y="42" text-anchor="end">longest streak <tspan fill="#3ddbc4">${kata(terpanjang, 'day')}</tspan></text>
${kotak.join('')}
${paket.reverse().join('\n')}
</svg>
`
);
console.log(`${total} kontribusi, runtun terpanjang ${terpanjang} hari, ${hari.length} kotak`);
