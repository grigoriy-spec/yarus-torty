// node build.mjs → готовый сайт в папке site/
import fs from 'fs'; import {buildSync} from 'esbuild'; import subset from 'subset-font'; import opentype from 'opentype.js';
fs.mkdirSync('site', {recursive: true});
const W = 'node_modules/@tabler/icons-webfont/dist/', css = fs.readFileSync(W + 'tabler-icons.min.css', 'utf8');
const used = new Set(['circle-check', 'alert-triangle', 'cake', 'clock', 'map-pin', 'phone', 'gift', 'heart', 'arrow-left', 'coffee', 'cookie']);   // часть иконок рисуется скриптом и на 3D-здании
const h = fs.readFileSync('src/index.html', 'utf8').replace(/\{\{([\w-]+)\}\}/g, (_, n) => (used.add(n), `<i class="ti ti-${n}" aria-hidden="true"></i>`));
const code = Object.fromEntries([...used].map(n => { const m = css.match(new RegExp(`\\.ti-${n}:before\\{content:"\\\\([0-9a-f]+)"`)); if (!m) throw new Error('нет иконки ' + n); return [n, m[1]]; }));
// из шрифта Tabler Icons берём только нужные значки
fs.writeFileSync('site/tabler-icons.woff2', await subset(fs.readFileSync(W + 'fonts/tabler-icons.ttf'), Object.values(code).map(c => String.fromCodePoint(parseInt(c, 16))).join(''), {targetFormat: 'woff2'}));
fs.writeFileSync('site/index.html', h);
for (const x of fs.readdirSync('src/img')) fs.copyFileSync('src/img/' + x, 'site/' + x);
// значок вкладки: торт из Tabler Icons
fs.writeFileSync('site/favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#2a35a8"/><g transform="translate(4 4)" fill="none" stroke="#ffd24d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + fs.readFileSync('icons/cake.svg', 'utf8').match(/<path[^>]+>/g).filter(x => !x.includes('M0 0h24')).join('') + '</g></svg>');
fs.writeFileSync('site/404.html', h.replace(/<body>[\s\S]*<\/body>/, '<body><main class="lost"><a class="logo" href="/">Ярус</a><h1>Такой страницы нет</h1><p>Возможно, ссылка устарела. Торты по-прежнему собираем на главной.</p><a class="cta" href="/">На главную</a></main></body>').replace(/(href=")(style\.css|favicon\.svg)/g, '$1/$2').replace(/<title>[^<]*/, '<title>Страница не найдена'));
fs.writeFileSync('site/style.css', `@font-face{font-family:"tabler-icons";src:url("tabler-icons.woff2") format("woff2");font-display:block}\n` + fs.readFileSync('src/style.css', 'utf8') + Object.entries(code).map(([n, c]) => `.ti-${n}::before{content:"\\${c}"}`).join('') + '\n');
// объёмные буквы вывески и значок торта
const f = fs.readFileSync('icons/YesevaOne-Regular.ttf'), font = opentype.parse(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)), p = font.getPath('Ярус', 0, 0, 100);
for (const c of p.commands) for (const k of ['y', 'y1', 'y2']) if (k in c) c[k] = -c[k];
fs.writeFileSync('src/generated.js', `// создаётся build.mjs\nexport const LOGO = ${JSON.stringify(p.toPathData(2))};\nexport const CAKE = ${JSON.stringify(fs.readFileSync('icons/cake.svg', 'utf8').match(/ d="[^"]+"/g).map(x => x.slice(4, -1)).filter(x => !x.startsWith('M0 0h24')))};\nexport const TI = ${JSON.stringify(Object.fromEntries(Object.entries(code).map(([n, c]) => [n, String.fromCodePoint(parseInt(c, 16))])))};\n`);
buildSync({entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', charset: 'utf8', outfile: 'site/app.js', legalComments: 'none'});
for (const x of fs.readdirSync('site')) console.log(x, Math.round(fs.statSync('site/' + x).size / 1024), 'КБ');
