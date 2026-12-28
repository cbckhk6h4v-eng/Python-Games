# Prints one small picture of everything in shots/ into the build log, for anyone who can read the log but not download the files.
# To see it: copy the lines between the markers and decode them as base64.
import base64, glob, io
from PIL import Image
pics = [Image.open(f).convert('RGB') for f in sorted(glob.glob('shots/*.png'), key=lambda f: int(''.join(c for c in f if c.isdigit()) or 0))]
if pics:
    small = [p.resize((250, round(250 * p.height / p.width))) for p in pics]
    cols = 6; high = max(p.height for p in small) + 8
    sheet = Image.new('RGB', (cols * 258, high * -(-len(small) // cols)), 'gray')
    for i, p in enumerate(small): sheet.paste(p, (i % cols * 258, i // cols * high))
    out = io.BytesIO(); sheet.save(out, 'JPEG', quality=70); text = base64.b64encode(out.getvalue()).decode()
    print('PREVIEW-START'); [print('P:' + text[i:i + 3000]) for i in range(0, len(text), 3000)]; print('PREVIEW-END')
