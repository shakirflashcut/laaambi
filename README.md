# Lambi Sadak

Kabhi khatam na hone wali sadak par chill driving game. HTML, CSS aur JavaScript (Three.js). Koi backend nahi, koi build step nahi.

## Chalana
`index.html` par double click karo. Chrome ya Edge me sabse achha chalta hai.

## GitHub par daalna
1. GitHub par naya **public** repository banao.
2. **Add file > Upload files** dabao aur is folder ki **saari files ek saath** daalo (ZIP nahi, andar ki files).
3. **Commit changes** dabao.
4. **Settings > Pages** > Branch: `main`, folder: `/ (root)` > **Save**.
5. 1-2 minute baad game ka link wahin dikhega.

## Kaunsi file kya karti hai
| File | Kaam |
|---|---|
| `index.html` | Page, buttons, files ka order |
| `style.css` | Screen ka design |
| `config.js` | **Settings: colour, number plate, speed, time, quality** |
| `utils.js` | Noise, textures, shared shader |
| `sky.js` | Aasman, baadal, sooraj, raat |
| `road.js` | Infinite sadak |
| `terrain.js` | Zameen, pahaad, paani |
| `nature.js` | Ped, ghaas, khambe, railing, milestone |
| `car.js` | Gaadi |
| `drive.js` | Controls, physics, auto drive, camera |
| `sound.js` | Engine, hawa, horn |
| `main.js` | Sab kuch jodta hai |
| `three.bundle.js` | Three.js library (MIT licence). Isko mat chhedna |

## Controls
W A S D / arrow: chalana, Space: handbrake, H: horn, C: camera, T: time, F: auto drive, R: wapas sadak par, M: sound, U: screen saaf, P: pause. Mouse se drag: camera ghumana. Phone par screen ke buttons.

## Apna 3D car model lagana
1. Model ki file ka naam `car.glb` rakho aur isi folder me daalo.
2. `config.js` me `carModel: ''` ko `carModel: 'car.glb'` karo.
3. Gaadi ulti dikhe to `carModelRotate` badlo (0, 90, 180, 270).
4. Pahiye tabhi ghoomenge jab model me unke naam me "wheel" ya "tyre" ho.
5. Ye online link par chalega. Double click se kholne par browser `.glb` ko block karta hai.

Model ki licence zaroor padho: game me use karna allowed ho, aur public GitHub par file rakhna bhi.
