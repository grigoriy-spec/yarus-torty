# Ярус

Сайт вымышленной кондитерской с 3D-конструктором тортов: цена и срок готовности считаются сразу, а в кондитерскую можно зайти.

- `npm install`, затем `npm start`: сборка и локальный сайт на http://127.0.0.1:8735
- `npm test`: проверка цен, сроков и ссылок на торт
- Меню и цены: `src/data.js`, торт: `src/cake.js`, здание: `src/shop.js`

## Модели

Торт и здание сделаны в Blender 5.2 скриптами на Python. Готовые файлы: `blender/cake.blend` и `blender/shop.blend`.

- `blender -b --factory-startup -P blender/cake.py` и то же с `shop.py`: построить модели заново
- `node blender/pack.mjs`: сжать их для сайта в `src/models/`

Three.js, esbuild, Tabler Icons. Каждый push в `main` обновляет https://yarus-torty.netlify.app

Шрифт Yeseva One распространяется по лицензии SIL Open Font License, значки Tabler Icons и Three.js по лицензии MIT.
