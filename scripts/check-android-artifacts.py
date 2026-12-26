"""Check CI release outputs before making the unsigned AAB available."""
import json
from pathlib import Path
import re
import struct
import sys
from zipfile import ZipFile


def require(valid, message):
    if not valid:
        raise SystemExit(message)


def check_manifest(badging, config):
    # aapt reports the manifest of the APK built from the same release variant.
    android = config['android']
    expected = (f"package: name='{android['package']}' versionCode='{android['versionCode']}' "
                f"versionName='{config['version']}'")
    require(badging.startswith(expected), 'Release package or version differs from app.json')
    require(f"application-label:'{config['name']}'" in badging.splitlines(), 'Unexpected launcher name')
    require('application-debuggable' not in badging, 'Debuggable release build')
    permissions = set(re.findall(r"^uses-permission[^:]*: name='([^']+)'", badging, re.MULTILINE))
    extra = permissions - {'android.permission.INTERNET',
                           android['package'] + '.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'}
    require(not extra, f'Review Android permissions and Play disclosures: {sorted(extra)}')
    print(expected, 'launcher:', config['name'], 'permissions:', sorted(permissions))


def check_library(name, raw):
    # Android arm64 and x86_64 use little-endian ELF64 headers. Every PT_LOAD
    # segment must support 16 KiB alignment, independently of APK ZIP alignment.
    require(raw.startswith(b'\x7fELF\x02\x01'), f'Unexpected library format: {name}')
    offset, = struct.unpack_from('<Q', raw, 32)
    stride, count = struct.unpack_from('<HH', raw, 54)
    loads = [struct.unpack_from('<Q', raw, pos + 48)[0]
             for pos in range(offset, offset + stride * count, stride)
             if struct.unpack_from('<I', raw, pos)[0] == 1]
    require(loads and min(loads) >= 16384, f'Check 16 KiB page compatibility: {name}')


def check_bundle(path):
    with ZipFile(path) as bundle:
        names = set(bundle.namelist())
        required = {'BundleConfig.pb', 'base/manifest/AndroidManifest.xml', 'base/assets/index.android.bundle'}
        require(required <= names, f'Missing app bundle entries: {sorted(required - names)}')
        require(not any(re.match(r'^META-INF/(SIG-|[^/]+\.(SF|RSA|DSA|EC)$)', n, re.I) for n in names),
                'Unexpected signing metadata in the unsigned bundle')
        libs = [n for n in names if re.match(r'^base/lib/(arm64-v8a|x86_64)/.+\.so$', n)]
        require(any('/arm64-v8a/' in n for n in libs), 'Missing arm64-v8a libraries')
        for name in libs:
            check_library(name, bundle.read(name))
        print(f'Checked {len(libs)} native 64-bit libraries. Owner upload signature still required.')


if __name__ == '__main__':
    require(len(sys.argv) == 3, 'Expected one APK badging output and one release AAB')
    check_manifest(Path(sys.argv[1]).read_text(encoding='utf-8'),
                   json.loads(Path('app.json').read_text(encoding='utf-8'))['expo'])
    check_bundle(sys.argv[2])
