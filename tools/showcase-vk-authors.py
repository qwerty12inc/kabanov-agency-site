#!/usr/bin/env python3
"""Витрина /web-projects/vk-authors — лендинги для авторов ВКонтакте 2026, предпросмотр для клиента.

Четыре страницы:
  /web-projects/vk-authors/hub          хаб
  /web-projects/vk-authors/profile      авторам профилей
  /web-projects/vk-authors/cases        кейсы
  /web-projects/vk-authors/communities  авторам сообществ (база знаний)

Исходники: GitLab kabanovagency/vk/authors2026, ветка staging (хаб, профиль, кейсы)
и kabanovagency/vk/knowledge, ветка main (сообщества). В обоих должны стоять зависимости:
`npm ci` в корне, а в authors2026 ещё в src/landings/hub и src/landings/cases.

    python3 tools/showcase-vk-authors.py <папка authors2026> <папка knowledge>

Скрипт сам собирает все четыре страницы под свои папки и готовит их к показу:
  * пути картинок и ссылка логотипа в JS переписаны под папку (Vite переписывает только HTML и CSS);
  * ссылки между лендингами ведут на соседние папки витрины, а не на vk.ru/vk_authors_…,
    которых у VK ещё нет;
  * noindex; форматы шрифтов otf/ttf удалены (woff2 и запасной woff остаются).
Счётчики Метрики и Top.Mail.Ru оставлены: клиент проверяет по ним разметку целей.

ВАЖНО: папка site/web-projects/vk-authors целиком пересоздаётся этим скриптом. Не кладите
в неё ничего руками и не выкатывайте её из другой копии репозитория — затрётся.
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

BASE = '/web-projects/vk-authors'
ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / 'site' / 'web-projects' / 'vk-authors'

# адреса из ТЗ -> страницы витрины
CROSS_LINKS = {
    'https://vk.ru/vk_authors_profile': f'{BASE}/profile',
    'https://vk.ru/vk_authors_cases': f'{BASE}/cases',
    'https://vk.ru/vk_authors_community': f'{BASE}/communities',
}


def build(cwd, name, tmp):
    out = tmp / name
    subprocess.run(['npx', 'vite', 'build', f'--base={BASE}/{name}/', '--outDir', str(out), '--emptyOutDir'],
                   cwd=cwd, check=True, stdout=subprocess.DEVNULL)
    return out


def prepare(out, name):
    for f in out.glob('fonts/**/*'):
        if f.suffix in ('.otf', '.ttf'):
            f.unlink()
    for junk in out.rglob('.DS_Store'):
        junk.unlink()
    stats = {}
    for js in out.glob('assets/*.js'):
        s = js.read_text(encoding='utf-8')
        s, stats['logo'] = re.subn(r'href:(["`])/\1', rf'href:\1{BASE}/{name}\1', s)
        s, stats['img'] = re.subn(r'(["`])/img/', rf'\1{BASE}/{name}/img/', s)
        s = s.replace(' /img/', f' {BASE}/{name}/img/')
        n = 0
        for src, dst in CROSS_LINKS.items():
            s, k = re.subn(re.escape(src) + r'(?=["`\'?])', dst, s)
            n += k
        stats['links'] = n
        js.write_text(s, encoding='utf-8')
    html_path = out / 'index.html'
    s = html_path.read_text(encoding='utf-8')
    s, n = re.subn(r'<head>', '<head>\n    <meta name="robots" content="noindex, nofollow" />', s, count=1)
    if n != 1:
        sys.exit(f'{name}: не найден <head>')
    html_path.write_text(s, encoding='utf-8')
    left = [p.name for p in out.glob('assets/*.js') if re.search(r'["`]/(img|fonts)/', p.read_text(encoding='utf-8'))]
    if left:
        sys.exit(f'{name}: остались пути от корня сайта в {left}')
    print(f'  {name}: {stats}')


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    authors, knowledge = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
    tmp = ROOT / '.work' / 'vk-authors'
    if tmp.exists():
        shutil.rmtree(tmp)
    tmp.mkdir(parents=True)

    pages = {
        'profile': authors,
        'hub': authors / 'src' / 'landings' / 'hub',
        'cases': authors / 'src' / 'landings' / 'cases',
        'communities': knowledge,
    }
    for name, cwd in pages.items():
        prepare(build(cwd, name, tmp), name)

    (tmp / 'index.html').write_text(f'''<!doctype html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="robots" content="noindex, nofollow" />
    <meta http-equiv="refresh" content="0; url={BASE}/hub" />
    <title>Лендинги для авторов ВКонтакте</title>
  </head>
  <body>
    <p><a href="{BASE}/hub">Хаб</a> · <a href="{BASE}/profile">Авторам профилей</a> · <a href="{BASE}/communities">Авторам сообществ</a> · <a href="{BASE}/cases">Кейсы</a></p>
  </body>
</html>
''', encoding='utf-8')

    if DEST.exists():
        shutil.rmtree(DEST)
    shutil.copytree(tmp, DEST)
    print(f'готово: {DEST.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
