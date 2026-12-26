"""Rebuild offline HanStudy fonts from the pinned Noto Sans SC source. See assets/fonts/README.md."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / 'assets' / 'fonts'
NOTO_SHA = 'a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da'
WEIGHTS = {'Medium': 500, 'Bold': 700}


def repertoire():
    # Use the assembled records, including editorial corrections and examples.
    words = json.loads(subprocess.check_output([
        'node', '--import', 'tsx', '-e',
        "process.stdout.write(JSON.stringify(require('./src/data/vocabulary.ts').VOCABULARY))",
    ], cwd=ROOT))
    ko = set()
    zh = set('汉你学懂旅深论加油中文学习！？”“《》「」…。，、；：（）·')
    for item in words:
        for key in ('word', 'exampleZh'):
            zh.update(item.get(key) or '')
        for key in ('meaningKo', 'exampleKo', 'partOfSpeech', 'pinyin', 'examplePinyin'):
            ko.update(item.get(key) or '')

    # Chinese snippets also occur inside Korean glosses and in the interface.
    for path in [ROOT / 'App.tsx', ROOT / 'src' / 'theme.ts', *(ROOT / 'src').rglob('*.tsx')]:
        zh.update(ch for ch in path.read_text(encoding='utf-8') if '\u3400' <= ch <= '\u9fff')
    han = {ch for ch in ko if '\u3400' <= ch <= '\u9fff'}
    print(f'Checked {len(words)} vocabulary records')
    return set(map(ord, zh | han)), set(map(ord, ko - han))


def check(font, required):
    missing = required - set(font.getBestCmap())
    if missing:
        raise ValueError('Missing code points ' + ', '.join(f'U+{v:04X}' for v in sorted(missing)))


def build(source, required):
    if hashlib.sha256(source.read_bytes()).hexdigest() != NOTO_SHA:
        raise ValueError('Expected the source pinned in assets/fonts/README.md')
    base = TTFont(source, recalcTimestamp=False)
    check(base, required)
    options = subset.Options()
    options.name_IDs = list(range(18))
    options.layout_features = []
    options.notdef_outline = True
    # Preserve tone-marked Latin for mixed-script prompts and pronunciation guides.
    latin = set(range(32, 0x250)) | set(range(0x300, 0x370)) | set(range(0x1e00, 0x1f00))
    processor = subset.Subsetter(options=options)
    processor.populate(unicodes=required | latin)
    processor.subset(base)
    for style, weight in WEIGHTS.items():
        font = instantiateVariableFont(base, {'wght': weight}, static=True)
        if 'STAT' in font:
            del font['STAT']
        # Match the static face's legacy flags to its OpenType weight.
        if weight == 700:
            font['head'].macStyle |= 1
            font['OS/2'].fsSelection = (font['OS/2'].fsSelection & ~(1 << 6)) | (1 << 5)
        name = font['name']
        name.names = [entry for entry in name.names if entry.nameID <= 17]
        family = 'HanStudy'
        full = f'{family} {style}'
        ps_name = f'{family}-{style}'
        for key, text in {
            1: full if style == 'Medium' else family,
            2: 'Regular' if style == 'Medium' else style,
            3: f'2.004;HSKU;{ps_name}', 4: full, 6: ps_name, 16: family, 17: style,
        }.items():
            name.setName(text, key, 3, 1, 0x409)
        target = FONTS / f'{ps_name}.ttf'
        font.save(target)
        with TTFont(target) as saved:
            check(saved, required)
            print(f'{target.name} covers {len(required)} required characters, {target.stat().st_size} bytes')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('Usage: python scripts/build-study-fonts.py <NotoSansSC-variable.ttf>')
    zh, ko = repertoire()
    for style in ['Regular', 'SemiBold', 'ExtraBold']:
        with TTFont(FONTS / f'Pretendard-{style}.otf') as font:
            check(font, ko)
    print(f'Pretendard covers {len(ko)} required characters across all three weights')
    licenses = {
        'pretendard': (FONTS / 'Pretendard-OFL.txt').read_text(encoding='utf-8'),
        'hanStudy': (FONTS / 'NotoSansSC-OFL.txt').read_text(encoding='utf-8'),
    }
    (FONTS / 'licenses.json').write_text(
        json.dumps(licenses, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    build(Path(sys.argv[1]), zh)
