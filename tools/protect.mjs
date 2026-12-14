// Закрыть страницу паролем без участия сервера.
//
// Зачем так. Деплой умеет только заливать файлы: конфиг nginx (а значит, и basic auth)
// меняется вручную по SSH. Поэтому страница шифруется при сборке (AES-256-GCM, ключ из
// пароля через PBKDF2-SHA256), а на сайт уезжает форма с шифртекстом. Браузер
// расшифровывает его встроенным WebCrypto; без пароля в HTML нет ни слова из страницы.
// Пароль не хранится нигде: ни в репозитории, ни на сервере.
//
// Запуск (пароль — только через переменную окружения, не аргументом и не в файле):
//   PAGE_PASSWORD=… node tools/protect.mjs <открытый.html> <site/…/index.html>
//   PAGE_PASSWORD=… node tools/protect.mjs --decrypt <site/…/index.html> <куда.html>
// Открытый HTML в репозиторий не кладём (он публичный) — держим в .work/.
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const ITER = 600000;
const b64 = (u8) => Buffer.from(u8).toString('base64');

async function keyFrom(password, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// Тот же код исполняется в браузере: вставляется в страницу через toString().
const client = (data, iter) => {
  const $ = (id) => document.getElementById(id);
  const form = $('f'), input = $('p'), msg = $('m'), KEY = 'kda-pass:' + location.pathname;
  const un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function open(password) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un(data.s), iterations: iter },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(data.i) }, key, un(data.c));
    return new TextDecoder().decode(plain);
  }
  async function attempt(password, silent) {
    msg.textContent = silent ? '' : 'Проверяю…';
    try {
      const html = await open(password);
      try { sessionStorage.setItem(KEY, password); } catch (e) {}
      document.open(); document.write(html); document.close();
    } catch (e) {
      try { sessionStorage.removeItem(KEY); } catch (e2) {}
      msg.textContent = silent ? '' : 'Пароль не подошёл';
      if (!silent) { input.select(); }
    }
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); if (input.value) attempt(input.value, false); });
  if (!(window.crypto && crypto.subtle)) { msg.textContent = 'Этот браузер не умеет открывать закрытые страницы'; return; }
  let saved = null; try { saved = sessionStorage.getItem(KEY); } catch (e) {}
  if (saved) attempt(saved, true);
};

const shell = (data) => `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Закрытая страница — kabanov.agency</title>
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/assets/images/uwd4WCJ9i6vHzzrPSdncKju4X2Q.png">
<style>
html,body{height:100%;margin:0}
body{background:#f5f4f0;color:#111;font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;display:flex;align-items:center;justify-content:center}
main{width:min(360px,calc(100% - 48px))}
h1{font-size:24px;line-height:1.2;margin:0 0 8px;font-weight:600}
p{margin:0 0 20px;color:#555}
form{display:flex;gap:8px}
input{flex:1;min-width:0;font:inherit;padding:12px 14px;border:1px solid #cfcdc6;border-radius:12px;background:#fff;color:inherit}
input:focus{outline:2px solid #111;outline-offset:1px}
button{font:inherit;padding:12px 18px;border:0;border-radius:12px;background:#111;color:#fff;cursor:pointer}
#m{min-height:1.4em;margin:12px 0 0;color:#b3261e}
a{color:inherit}
</style>
</head>
<body>
<main>
<h1>Страница закрыта паролем</h1>
<p>Введите пароль, чтобы открыть. Вернуться на <a href="/">главную</a>.</p>
<form id="f" autocomplete="off">
<input id="p" type="password" aria-label="Пароль" placeholder="Пароль" autofocus required>
<button type="submit">Открыть</button>
</form>
<p id="m" role="status" aria-live="polite"></p>
<noscript><p>Чтобы открыть страницу, включите JavaScript.</p></noscript>
</main>
<script>(${client.toString()})(${JSON.stringify(data)},${ITER});</script>
</body>
</html>
`;

const args = process.argv.slice(2);
const decrypt = args[0] === '--decrypt';
if (decrypt) args.shift();
const [src, dst] = args;
const password = process.env.PAGE_PASSWORD;
if (!src || !dst || !password) {
  console.error('нужно: PAGE_PASSWORD=… node tools/protect.mjs [--decrypt] <откуда> <куда>');
  process.exit(1);
}

if (decrypt) {
  const m = readFileSync(src, 'utf8').match(/\}\)\((\{"s":"[^"]+","i":"[^"]+","c":"[^"]+"\}),\d+\);<\/script>/);
  if (!m) { console.error('в файле нет зашифрованной страницы'); process.exit(1); }
  const d = JSON.parse(m[1]), un = (s) => Buffer.from(s, 'base64');
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(d.i) }, await keyFrom(password, un(d.s)), un(d.c));
    writeFileSync(dst, Buffer.from(plain));
  } catch { console.error('пароль не подошёл'); process.exit(1); }
} else {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(password, salt), readFileSync(src));
  writeFileSync(dst, shell({ s: b64(salt), i: b64(iv), c: b64(new Uint8Array(cipher)) }));
}
console.log(`${decrypt ? 'расшифровано' : 'зашифровано'}: ${dst}`);
