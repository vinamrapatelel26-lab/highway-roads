# Highway Roads

A vibe-coded driving game built with JavaScript and WebGL 2, inspired by [Slow Roads](https://slowroads.io/) by Anslo.

Take the bends through the Western Ghats, cruise along the Konkan Coast or weave through yellow taxis under New York's theater signs. There’s no finish line. Pick a car, set the weather and drive as far as you like.

![New York City at night, with theater lights, taxis and a marked crossing](new-york.jpg)

*New York at night, rendered with the game's scenery and lighting shaders. The player car and HUD are hidden.*

## Take a drive

**[Play Highway Roads in the browser](https://vinamrapatelel26-lab.github.io/highway-roads/)**

Try the Suzuki Swift hatchback or the 2017 Honda City sedan in the garage. In v11, steering responds more quickly to sustained turns and changes of direction at high speeds.

The menu can open before the detailed car arrives. You'll see a lightweight car while it loads. The default BMW M4 and game files together are about 8.5 MB before transfer compression. Other cars can download in the background. Turn off **Preload cars while driving** under **Drive settings > Driving** if you're on a limited connection.

For offline play

1. Choose **Code → Download ZIP** on GitHub and extract the whole folder.
2. Open **index.html** in a desktop browser with WebGL 2 and hardware acceleration. Keep the JavaScript files together. The game works offline.
3. Press **Enter**, pick a car in **Garage** and select **Start drive**.

Use **WASD** or the arrow keys to drive. Press **C** twice for the cockpit, **F** for Autodrive and **P** to pause. The [driving guide](GUIDE.md) covers the gearbox, mirrors, signals, custom cars and all controls.

## Three drives to try

| Route | Settings | Try this |
| --- | --- | --- |
| Western Ghats | Dawn, two lanes, light traffic | Pick Calm and watch the hills roll by. |
| Indian Highway | Day, four lanes, moderate traffic | Switch between Normal and Aggressive to compare overtakes. |
| New York City | Night, four lanes | Follow the avenue through five districts. Side streets are scenery. |

The other two routes are **Thar Desert** and **Konkan Coast**. A road seed lets you return to the same layout. Traffic keeps left in India and right in New York.

Autodrive signals before changing lanes and waits for a clear gap. Calm defaults to 70 km/h, Normal to 110 and Aggressive to 165. Change the active target with **I** and **K**, or take over by steering or braking.

## Credits

Thank you to **Anslo** for [Slow Roads](https://slowroads.io/) and to the artists whose models make this garage possible. Highway Roads is an independent project.

| Garage | Model maker | Model license |
| --- | --- | --- |
| [Suzuki Swift](https://sketchfab.com/3d-models/suzuki-swift-0c95b53e58f348b4b6f13735707c611e) | [r34maxpro](https://sketchfab.com/unitygtt34) · [jsa201077](https://sketchfab.com/unityjsa7) (GLB metadata) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [BMW M4 Competition](https://sketchfab.com/3d-models/bmw-m4-competition-m-package-5c0a2dafb1ad408d9fc9eeef9aee531b) | [SRT Performance](https://sketchfab.com/TheRealSRT) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Audi RS7](https://sketchfab.com/3d-models/audi-rs7-free-low-poly-d54df8dbc0904a3980d0dd1a8095caf8) | [Black Snow](https://sketchfab.com/BlackSnow02) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Honda City 2017](https://sketchfab.com/3d-models/honda-city-2017-75671276d4da476294202a5dc050a99e) | [dewa](https://sketchfab.com/dewa) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Porsche 911 GT3](https://sketchfab.com/3d-models/porsche-911-gt3-78d5c47ab2554c2592b7e499179a0792) | [ChevroletSS](https://sketchfab.com/ChevroletSS) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Mahindra Thar 4x4](https://sketchfab.com/3d-models/thar-4x4-66ee970b18014c98a1750064b65657b0) | [MB_Mahesh](https://sketchfab.com/MB_Mahesh) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Toyota Fortuner](https://sketchfab.com/3d-models/toyota-fortuner-8e74de890a2042178482f2c0ba920505) | [r34maxpro](https://sketchfab.com/3d-models/toyota-fortuner-8e74de890a2042178482f2c0ba920505) (listed on Sketchfab) · [jsa201077](https://sketchfab.com/unityjsa7) (GLB metadata) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

The M4 was obtained through [lukaizj/car-mod-saas](https://github.com/lukaizj/car-mod-saas/blob/main/public/models/ATTRIBUTION.md). See [full model credits](CREDITS.md) for source links, modifications and checksums.

Each bundled car is credited under CC BY 4.0 in this release. Keep the artist credits, license links and notes about modifications with redistributed models. The game code has no separate open-source license. Vehicle names and marks belong to their respective owners.

## Development

No build step or package installation is needed. Start with [the source guide](GUIDE.md#source-layout). To run the simulation and rendering checks, use Node.js 24 and run `node test-stream.cjs` and `node test.cjs` in the project folder. These checks use a mock browser and graphics context.
