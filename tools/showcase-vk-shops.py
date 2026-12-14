#!/usr/bin/env python3
"""Витрина лендинга «Авторам шопсов» (редизайн 2026) — предпросмотр для клиента.

Исходники: GitLab kabanovagency/vk/socom, ветка redesign-2026. Две папки на сайте:

  /web-projects/vk-shops         — только десктопная вёрстка (вариант desktop)
  /web-projects/vk-shops-mobile  — только мобильная вёрстка (вариант mobile)

Копии от 14.12.2026 (ветка redesign-2026-20261214: новые экраны в шапке, видео в блоке подкаста):

  /web-projects/vk-shops_20261214         — вариант desktop_20261214
  /web-projects/vk-shops-mobile_20261214  — вариант mobile_20261214

Адаптивность в обеих выключена нарочно: клиент ещё не передал макеты телефона и планшета,
поэтому десктоп и мобильную показываем раздельно. Когда вёрстка будет сверена с макетами —
собрать одну папку вариантом adaptive.

    # в папке исходников; BASE_PATH — папка витрины без косых черт по краям
    BASE_PATH=web-projects/vk-shops npx vite build
    # в этом репозитории
    python3 tools/showcase-vk-shops.py <папка build> desktop

    BASE_PATH=web-projects/vk-shops-mobile npx vite build
    python3 tools/showcase-vk-shops.py <папка build> mobile

Что делает скрипт со сборкой:
  * пути картинок в JS переписаны под папку (Vite сам переписывает только HTML и CSS);
  * счётчик Top.Mail.Ru и скрипт API лендингов ВКонтакте убраны — это счётчик боевого
    лендинга, предпросмотр не должен портить ему статистику;
  * noindex;
  * лишние форматы шрифтов (otf/ttf/woff) удалены, браузеры берут woff2;
  * вёрстка зафиксирована по варианту (см. VARIANTS).
"""
import re
import shutil
import sys
from pathlib import Path

DESKTOP_VIEWPORT = 1440  # в такую ширину телефон и планшет отрисовывают десктопную страницу
DESKTOP_MIN_WIDTH = 1024  # с этой ширины в исходниках начинается десктопная вёрстка
TABLET_MIN_WIDTH = 768  # с этой ширины мобильная вёрстка увеличивается вдвое (планшет)
MOBILE_COLUMN = 390  # ширина колонки мобильной версии на большом экране

VARIANTS = {
    # папка витрины для каждого варианта
    'desktop': 'vk-shops',
    'mobile': 'vk-shops-mobile',
    'adaptive': 'vk-shops',
    'desktop_20261214': 'vk-shops_20261214',
    'mobile_20261214': 'vk-shops-mobile_20261214',
}
NEVER = '@media (min-width:99999px)'
ROOT = Path(__file__).resolve().parent.parent


def sub(text, pattern, repl, expect_min=1, flags=0):
    text, n = re.subn(pattern, repl, text, flags=flags)
    if n < expect_min:
        sys.exit(f'не найдено в сборке: {pattern}')
    return text


def main():
    if len(sys.argv) != 3 or sys.argv[2] not in VARIANTS:
        sys.exit(__doc__)
    build, variant = Path(sys.argv[1]), sys.argv[2]
    base = f'/web-projects/{VARIANTS[variant]}'
    dest = ROOT / 'site' / 'web-projects' / VARIANTS[variant]
    if not (build / 'index.html').is_file():
        sys.exit(f'нет {build}/index.html — сначала соберите проект')
    html = (build / 'index.html').read_text(encoding='utf-8')
    if f'{base}/assets/' not in html:
        sys.exit(f'сборка сделана не под {base}: пересоберите с BASE_PATH={base.strip("/")}')

    if dest.exists():
        shutil.rmtree(dest)
    shutil.copytree(build, dest)

    removed = 0
    for f in dest.glob('fonts/**/*'):
        if f.suffix in ('.otf', '.ttf', '.woff'):
            removed += f.stat().st_size
            f.unlink()

    # --- JS: пути картинок и видео из public/
    for js in dest.glob('assets/*.js'):
        s = js.read_text(encoding='utf-8')
        s = sub(s, r'(["`])/img/', rf'\1{base}/img/')
        s = s.replace(' /img/', f' {base}/img/')  # второй адрес внутри srcset
        s = re.sub(r'(["`])/video/', rf'\1{base}/video/', s)
        js.write_text(s, encoding='utf-8')

    # --- HTML
    html_path = dest / 'index.html'
    s = html_path.read_text(encoding='utf-8')
    s = sub(s, r'<head>', '<head>\n    <meta name="robots" content="noindex, nofollow" />')
    # скрипт API лендингов ВКонтакте (document.write) и счётчик Top.Mail.Ru
    s = sub(s, r'<script>\s*\(function \(\) \{\s*var params = new URLSearchParams.*?</script>\s*', '', flags=re.S)
    s = sub(s, r'<script[^>]*>\s*var _tmr = window\._tmr.*?</script>\s*', '', flags=re.S)
    s = sub(s, r'<noscript>\s*<div>\s*<img src="https://mytopf\.com.*?</noscript>\s*', '', expect_min=0, flags=re.S)
    if variant.startswith('desktop'):
        s = sub(s, r'<meta name="viewport" content="[^"]*"\s*/?>',
                f'<meta name="viewport" content="width={DESKTOP_VIEWPORT}" />')
    still = [c for c in ('mytopf', 'landings_api', '_tmr') if c in s]
    if still:
        sys.exit(f'в index.html остались счётчики: {still}')
    html_path.write_text(s, encoding='utf-8')

    # --- CSS: фиксируем вёрстку
    for css in dest.glob('assets/*.css'):
        s = css.read_text(encoding='utf-8')
        if variant.startswith('desktop'):
            # десктопные правила действуют на любой ширине
            s = sub(s, rf'@media \(min-width: ?{DESKTOP_MIN_WIDTH}px\)', '@media (min-width:0px)', expect_min=10)
            # окно браузера уже десктопного минимума — горизонтальная прокрутка вместо сломанной вёрстки
            s += f'\nbody{{min-width:{DESKTOP_MIN_WIDTH}px}}\n'
        elif variant.startswith('mobile'):
            # десктопные и планшетные правила не действуют никогда
            s = sub(s, r'@media \(min-width: ?(?:\d{3,4})px\)', NEVER, expect_min=10)
            # на большом экране мобильная страница — колонка шириной с телефон по центру;
            # 100vw в стилях обложки заменяем на ширину колонки
            s = s.replace('100vw', f'min(100vw, {MOBILE_COLUMN}px)')
            s += (f'\nhtml{{background:#cdd0dc}}'
                  f'\nbody{{max-width:{MOBILE_COLUMN}px;margin:0 auto;box-shadow:0 0 40px rgba(0,0,0,.12)}}\n')
        css.write_text(s, encoding='utf-8')

    left = [p.name for p in dest.glob('assets/*.js') if re.search(r'["`]/(img|video)/', p.read_text(encoding='utf-8'))]
    if left:
        sys.exit(f'остались пути /img/ или /video/ без папки: {left}')
    print(f'готово: {dest.relative_to(ROOT)}, вариант {variant}, удалено дублей шрифтов {removed / 1e6:.1f} МБ')


if __name__ == '__main__':
    main()
