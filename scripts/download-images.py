#!/usr/bin/env python3
"""Скачивает арты из Figma в assets/games/.
Ссылки Figma временные (7 дней). Если они истекли — экспортируйте картинки из файла Figma
(страница «Game Art (AI placeholders)» → Export → JPG) и положите в assets/games/ с именами из списка ниже.
Запуск:  python scripts/download-images.py
"""
import os, urllib.request

IMAGES = {
    "arc-raiders": "https://www.figma.com/api/mcp/asset/41c3bb3d-b079-4609-9a09-bed18f96995f.jpg",
    "forza-horizon-6": "https://www.figma.com/api/mcp/asset/b21410a9-cb60-4b8e-90bc-bb2042391108.jpg",
    "resident-evil-requiem": "https://www.figma.com/api/mcp/asset/2765057f-26c3-45f3-9ca3-2a638a03e542.jpg",
    "battlefield-6": "https://www.figma.com/api/mcp/asset/4d98c1b1-2af1-4730-a079-b310a5d7f74a.jpg",
    "baldurs-gate-3": "https://www.figma.com/api/mcp/asset/83f56914-16e5-4172-9349-edafca6e3a74.jpg",
    "cyberpunk-2077": "https://www.figma.com/api/mcp/asset/074ded42-6f48-4272-9708-f821f3fe4ea0.jpg",
    "clair-obscur-expedition-33": "https://www.figma.com/api/mcp/asset/afeefb8b-1fed-4265-8930-b484f3ba9e40.jpg",
    "slay-the-spire-2": "https://www.figma.com/api/mcp/asset/c364f87c-7ee1-4e4d-9362-3386f9415096.jpg",
    "stardew-valley": "https://www.figma.com/api/mcp/asset/e2679626-76ac-4593-b4ac-c400c865df83.jpg",
    "palworld": "https://www.figma.com/api/mcp/asset/79c8722f-363b-468d-993b-07744e7060cc.jpg",
    "elden-ring": "https://www.figma.com/api/mcp/asset/f5afa544-3987-456e-b47e-f006342dc06f.jpg",
    "balatro": "https://www.figma.com/api/mcp/asset/615014e1-453a-41c2-bd7d-e5c1e2e6c9b9.jpg",
}
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "games")
os.makedirs(root, exist_ok=True)
for slug, url in IMAGES.items():
    path = os.path.join(root, slug + ".jpg")
    try:
        urllib.request.urlretrieve(url, path); print("ok  ", slug)
    except Exception as e:
        print("FAIL", slug, e)
