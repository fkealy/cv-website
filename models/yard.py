"""The apiary's 2 pictures, from ones that are already made.

    python3 models/yard.py <the painted country, a wide picture with its horizon 72% of the way down>

shed.webp is the front of the shed from the knock at the start (front-wide, with
its door hung in it), so it's the same shed. country.webp is what's past the
hedge, turned round so the light's on the left like the sun in the yard."""
import os, sys
from PIL import Image, ImageOps
HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', 'public', 'assets', 'hive')
OUT = os.path.join(ART, 'yard')
os.makedirs(OUT, exist_ok=True)
wall = Image.open(os.path.join(ART, 'start', 'front-wide.webp')).convert('RGBA')
door = Image.open(os.path.join(ART, 'start', 'door.webp')).convert('RGBA').resize((338, 770), Image.LANCZOS)
back = Image.new('RGBA', wall.size, (20, 14, 8, 255))
back.alpha_composite(door, (851, 181))
back.alpha_composite(wall)
# 4.3 m of it, from under the eaves to the ground
back.convert('RGB').crop((200, 34, 1900, 950)).resize((1360, 733), Image.LANCZOS).save(os.path.join(OUT, 'shed.webp'), quality=84, method=6)
if len(sys.argv) > 1:
    ImageOps.mirror(Image.open(sys.argv[1]).convert('RGB')).resize((2048, 1158), Image.LANCZOS).save(os.path.join(OUT, 'country.webp'), quality=86, method=6)
