import os
from PIL import Image, ImageStat

files = [
    'abar logo.png',
    'abr-energy-frontend/public/abar-energy-logo.png',
    'AbrEnergy/media/company/logo/Logo_1.jpg',
    'AbrEnergy/media/company/logo/abar_logo.png',
    'AbrEnergy/media/company/logo/abar_logo_8F0acEq.png',
    'AbrEnergy/media/company/favicon/abar_logo.png',
    'AbrEnergy/media/company/favicon/favicon.ico',
    'abr-energy-frontend/src/app/icon.png',
    'abr-energy-frontend/src/app/apple-icon.png',
    'abr-energy-frontend/src/app/favicon.ico',
]

for f in files:
    if os.path.exists(f):
        img = Image.open(f)
        bbox = img.getbbox() if 'A' in img.mode else None
        print(f"File: {f}")
        print(f"  Format: {img.format}, Size: {img.size}, Mode: {img.mode}, BBox: {bbox}")
        if img.format == 'ICO':
            # Check frames
            sizes = []
            try:
                for i in range(10):
                    img.seek(i)
                    sizes.append(img.size)
            except EOFError:
                pass
            print(f"  ICO embedded frame sizes: {sizes}")
    else:
        print(f"File: {f} NOT FOUND")
