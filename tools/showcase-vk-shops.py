#!/usr/bin/env python3
"""Витрина /web-projects/vk-shops — лендинг «Авторам шопсов» (редизайн 2026), предпросмотр для клиента.

Исходники: GitLab kabanovagency/vk/socom, ветка redesign-2026.

    BASE_PATH=web-projects/vk-shops npx vite build      # в папке исходников, результат — build/
    python3 tools/showcase-vk-shops.py <папка build>    # в этом репозитории

Скрипт кладёт сборку в site/web-projects/vk-shops и готовит её к показу:
  * пути картинок в JS переписаны под папку (Vite сам переписывает только HTML и CSS);
  * счётчик Top.Mail.Ru и скрипт API лендингов ВКонтакте убраны — это счётчик боевого
    лендинга, предпросмотр не должен портить ему статистику;
  * noindex;
  * лишние форматы шрифтов (otf/ttf/woff) удалены, браузеры берут woff2.

DESKTOP_ONLY — адаптивность выключена, пока клиент не передал макеты телефона и планшета:
страница на любом устройстве показывает десктопную вёрстку, телефон и планшет уменьшают
её целиком. Когда макеты появятся и вёрстка будет сверена — поставить False и пересобрать.
"""
import re
import shutil
import sys
from pathlib import Path

DESKTOP_ONLY = True
DESKTOP_VIEWPORT = 1440  # в такую ширину телефон и планшет отрисовывают страницу
DESKTOP_MIN_WIDTH = 1024  # с этой ширины начинается десктопная вёрстка

BASE = '/web-projects/vk-shops'
ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / 'site' / 'web-projects' / 'vk-shops'


def sub(text, pattern, repl, expect_min=1, flags=0):
    text, n = re.subn(pattern, repl, text, flags=flags)
    if n < expect_min:
        sys.exit(f'не найдено в сборке: {pattern}')
    return text


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    counters_left = ('mytopf', 'landings_api', '_tmr')
    build = Path(sys.argv[1])
    if not (build / 'index.html').is_file():
        sys.exit(f'нет {build}/index.html — сначала соберите проект')

    if DEST.exists():
        shutil.rmtree(DEST)
    shutil.copytree(build, DEST)

    removed = 0
    for f in DEST.glob('fonts/**/*'):
        if f.suffix in ('.otf', '.ttf', '.woff'):
            removed += f.stat().st_size
            f.unlink()

    # --- JS: пути картинок из public/
    for js in DEST.glob('assets/*.js'):
        s = js.read_text(encoding='utf-8')
        s = sub(s, r'(["`])/img/', rf'\1{BASE}/img/')
        s = s.replace(f' /img/', f' {BASE}/img/')  # второй адрес внутри srcset
        js.write_text(s, encoding='utf-8')

    # --- HTML
    html_path = DEST / 'index.html'
    s = html_path.read_text(encoding='utf-8')
    s = sub(s, r'<head>', '<head>\n    <meta name="robots" content="noindex, nofollow" />')
    # скрипт API лендингов ВКонтакте (document.write) и счётчик Top.Mail.Ru
    s = sub(s, r'<script>\s*\(function \(\) \{\s*var params = new URLSearchParams.*?</script>\s*', '', flags=re.S)
    s = sub(s, r'<script[^>]*>\s*var _tmr = window\._tmr.*?</script>\s*', '', flags=re.S)
    s = sub(s, r'<noscript>\s*<div>\s*<img src="https://mytopf\.com.*?</noscript>\s*', '', expect_min=0, flags=re.S)
    if DESKTOP_ONLY:
        s = sub(s, r'<meta name="viewport" content="[^"]*"\s*/?>',
                f'<meta name="viewport" content="width={DESKTOP_VIEWPORT}" />')
    still = [c for c in counters_left if c in s]
    if still:
        sys.exit(f'в index.html остались счётчики: {still}')
    html_path.write_text(s, encoding='utf-8')

    # --- CSS: десктопная вёрстка на любой ширине
    if DESKTOP_ONLY:
        for css in DEST.glob('assets/*.css'):
            s = css.read_text(encoding='utf-8')
            s = sub(s, rf'@media \(min-width: ?{DESKTOP_MIN_WIDTH}px\)', '@media (min-width:0px)', expect_min=10)
            # окно браузера уже десктопного минимума — горизонтальная прокрутка вместо сломанной вёрстки
            s += f'\nbody{{min-width:{DESKTOP_MIN_WIDTH}px}}\n'
            css.write_text(s, encoding='utf-8')

    left = [p.name for p in DEST.glob('assets/*.js') if re.search(r'["`]/img/', p.read_text(encoding='utf-8'))]
    if left:
        sys.exit(f'остались пути /img/ без папки: {left}')
    print(f'готово: {DEST.relative_to(ROOT)}, адаптивность {"выключена" if DESKTOP_ONLY else "включена"}, '
          f'удалено дублей шрифтов {removed / 1e6:.1f} МБ')


if __name__ == '__main__':
    main()
