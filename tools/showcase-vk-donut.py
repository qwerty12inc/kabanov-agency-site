#!/usr/bin/env python3
"""Витрина /web-projects/vk-donut — лендинг VK Доната с новыми монетками, предпросмотр для клиента.

Исходники: GitLab kabanovagency/vk/vk-donut, ветка coins-update (от staging-donut-2.0).

    # в папке исходников
    BASE_PATH=web-projects/vk-donut npx vite build --outDir ../build --emptyOutDir
    cp -a public/. ../build/
    # в этом репозитории
    python3 tools/showcase-vk-donut.py <папка build>

Скрипт кладёт сборку в site/web-projects/vk-donut и готовит её к показу:
  * убирает счётчики боевого лендинга (GTM, Яндекс.Метрика, Top.Mail.Ru) и скрипт API
    лендингов ВКонтакте — предпросмотр не должен портить статистику vk.ru/donuts;
  * ставит noindex.
Страница «Турбодонат» (support-authors-program) в витрину не входит.
"""
import re
import shutil
import sys
from pathlib import Path

BASE = '/web-projects/vk-donut'
ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / 'site' / 'web-projects' / 'vk-donut'
COUNTER_MARKS = ('googletagmanager', 'mc.yandex', '_tmr', 'top-fwz1', 'landings_api')


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    build = Path(sys.argv[1])
    html = (build / 'index.html').read_text(encoding='utf-8')
    if f'{BASE}/assets/' not in html:
        sys.exit(f'сборка сделана не под {BASE}: пересоберите с BASE_PATH={BASE.strip("/")}')

    if DEST.exists():
        shutil.rmtree(DEST)
    shutil.copytree(build, DEST)

    removed = 0

    def drop(match):
        nonlocal removed
        block = match.group(0)
        if any(mark in block for mark in COUNTER_MARKS):
            removed += 1
            return ''
        return block

    # счётчики — обычные <script> без src и их <noscript>-пары
    html = re.sub(r'<script>.*?</script>\s*', drop, html, flags=re.S)
    html = re.sub(r'<noscript>.*?</noscript>\s*', drop, html, flags=re.S)
    left = [m for m in COUNTER_MARKS if m in html]
    if left or removed < 4:
        sys.exit(f'счётчики убраны не все: найдено блоков {removed}, осталось {left}')
    html, n = re.subn(r'<head>', '<head><meta name="robots" content="noindex, nofollow">', html, count=1)
    if n != 1:
        sys.exit('не найден <head>')
    (DEST / 'index.html').write_text(html, encoding='utf-8')
    print(f'готово: {DEST.relative_to(ROOT)}, убрано блоков счётчиков: {removed}')


if __name__ == '__main__':
    main()
