"""Compare two capture folders pixel-for-pixel.   usage: python3 compare.py <before> <after>
   Exit code 0 = identical, 1 = something changed (lists which screens)."""
import sys, os
a, b = sys.argv[1], sys.argv[2]
names = sorted(f for f in os.listdir(a) if f.endswith('.png'))
changed = [f for f in names if not os.path.exists(os.path.join(b, f)) or open(os.path.join(a, f), 'rb').read() != open(os.path.join(b, f), 'rb').read()]
extra = [f for f in os.listdir(b) if f.endswith('.png') and f not in names]
print('compared %d images' % len(names))
if not changed and not extra:
    print('IDENTICAL - no screen changed.'); sys.exit(0)
print('CHANGED screens (role__tab):'); [print('  ', f.replace('.png', '')) for f in changed]
[print('   NEW:', f) for f in extra]
sys.exit(1)
