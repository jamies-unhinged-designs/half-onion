"""Draw the PNG app icons with the standard library (run once; outputs are committed)."""
import struct, sys, zlib

def png(size, path):
    green, cream, tan = (0x3f, 0x6b, 0x3a), (0xf4, 0xea, 0xd7), (0xc9, 0xa7, 0x7c)
    rows = []
    c = size / 2
    r = size * 0.32
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            px = green
            dx, dy = x - c, y - c * 1.06
            d = (dx * dx + dy * dy) ** 0.5
            if d < r and x < c:
                px = cream
                if abs(d - r * 0.62) < size * 0.012 or abs(d - r * 0.3) < size * 0.012:
                    px = tan
            if abs(x - c) < size * 0.012 and abs(dy) < r:
                px = cream
            row += bytes(px)
        rows.append(bytes(row))
    raw = b''.join(rows)
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
    data += chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    open(path, 'wb').write(data)

for s in (192, 512):
    png(s, '{}/icon-{}.png'.format(sys.argv[1], s))
