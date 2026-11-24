from PIL import Image
import numpy as np

img = Image.open('abar logo.png')
arr = np.array(img)
alpha = arr[:, :, 3] > 50

h, w = alpha.shape
visited = np.zeros((h, w), dtype=bool)
current_label = 0
components = []

for y in range(h):
    for x in range(w):
        if alpha[y, x] and not visited[y, x]:
            current_label += 1
            queue = [(y, x)]
            visited[y, x] = True
            comp_pixels = []
            while queue:
                cy, cx = queue.pop()
                comp_pixels.append((cy, cx))
                for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]:
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w:
                        if alpha[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            queue.append((ny, nx))
            
            ys = [p[0] for p in comp_pixels]
            xs = [p[1] for p in comp_pixels]
            c_arr = [arr[p[0], p[1], :3] for p in comp_pixels]
            avg_c = np.mean(c_arr, axis=0)
            components.append({
                'label': current_label,
                'count': len(comp_pixels),
                'ymin': min(ys), 'ymax': max(ys),
                'xmin': min(xs), 'xmax': max(xs),
                'avg_color': avg_c
            })

components.sort(key=lambda c: c['count'], reverse=True)
for c in components:
    w_box = c['xmax'] - c['xmin'] + 1
    h_box = c['ymax'] - c['ymin'] + 1
    print(f"Component: size={c['count']}, x=[{c['xmin']}, {c['xmax']}] (w={w_box}), y=[{c['ymin']}, {c['ymax']}] (h={h_box}), avg_rgb={c['avg_color'].round(1)}")
