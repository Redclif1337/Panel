# fix-encoding.py — превращает JS-файл в чистый ASCII
# вся кириллица уходит в \uXXXX-последовательности (для JS это тот же текст)
# запуск: py fix-encoding.py assets/js/core.js
import sys, shutil

if len(sys.argv) < 2:
    print('использование: py fix-encoding.py <путь-к-js-файлу>')
    sys.exit(1)
p = sys.argv[1]
raw = open(p, 'rb').read()
try:
    s = raw.decode('utf-8'); enc = 'utf-8'
except UnicodeDecodeError:
    s = raw.decode('cp1251'); enc = 'cp1251'
shutil.copy(p, p + '.bak')
out = []
for ch in s:
    cp = ord(ch)
    if cp < 128:
        out.append(ch); continue
    if cp > 0xFFFF:  # эмодзи — суррогатная пара
        cp -= 0x10000
        out.append('\\u%04x\\u%04x' % (0xD800 + (cp >> 10), 0xDC00 + (cp & 0x3FF)))
    else:
        out.append('\\u%04x' % cp)
open(p, 'w', encoding='ascii').write(''.join(out))
print('источник прочитан как', enc, '| пересохранено в ASCII | бэкап: ' + p + '.bak')
