# Highway Roads

A vibe-coded driving game built with JavaScript and WebGL 2, inspired by [Slow Roads](https://slowroads.io/) by Anslo.

Take the bends through the Western Ghats, cruise along the Konkan Coast or weave through yellow taxis under New York's theater signs. There’s no finish line. Pick a car, set the weather and drive as far as you like.

![New York City at night, with theater lights, taxis and a marked crossing](new-york.jpg)

*New York at night, rendered with the game's scenery and lighting shaders. The player car and HUD are hidden.*

## V14 on PC

- **Ladakh** is an endless, fictional two-lane pass. Try a daytime drive with light traffic. Brake before the chevrons and look across the lake for the next switchback. Road style changes the radius of the hairpins.
- **Indian Highway** has two, four, six and eight lanes in total. Watch the flyover traffic and passing trains. The entrance and exit lanes and railway crossings are scenery. On divided roads, switch on optional toll booths to see the FASTag reader and opening barriers. Keep your vehicle centred between the islands.
- **Driving** lets you choose RWD. Apply throttle while steering or tap the handbrake to start a slide. Countersteer and ease off to recover. Low gears increase engine braking.
- **Launch control** works in the M4, RS7, 911 GT3, M5 CS and Huracán. Select Sport or Track with **3**. At a standstill in first gear, hold **W** and **S** together, then release **S**.
- **Controls** includes gamepad and wheel settings. Press a controller button, select a device, and use the live axis readings to map steering, throttle and brake. Reverse axes as needed. For shared pedals, choose the throttle axis and enable shared mode. Browser support varies by device. Wheel support uses the Gamepad API without force feedback.
- **Indian Truck** plays the supplied MP3 only while you hold **N**. The recording repeats until release. Other vehicles keep their own sounds.

Choose **Indian Truck** and **Cockpit** for a high driving position behind a split windscreen. The decorated cab has a large three-spoke wheel, analogue gauges and tall mirrors. Hold **N** to press the horn pad and play the recorded truck horn. Press **4** to switch the dash display.

Try **BMW M5 CS** or **Lamborghini Huracán** on a four-lane Indian highway. Select **Aggressive** and press **F** to watch Autodrive chase a 260 km/h target, signal for tight passes on either side and sound the horn when boxed in. Use **I / K** to adjust the target. Top speed, grip, bends and congestion still matter.

Turn on **Dynamic weather** for rain, lightning and fog. Use **C** to enter the cockpit and **4** to change its display. Press **F8** to freeze a shot, drag to aim and press **Enter** to save a PNG.

The engine starts automatically. Hold **W** for full power. Press **U** to hide the corner displays. In **Settings > Graphics**, set **Frame limit** to **Display** and enable the FPS counter to check performance. See the [PC guide](GUIDE.md#v133-on-pc) for the complete controls.

For a rainy run, select the **BMW M5 CS**, **Indian Highway**, **Thunderstorm** and **Sunset**. Switch on Autodrive with **F** and use **C** to try the bonnet, bumper and cinematic cameras. Listen for passing trucks and the change in sound as the road enters the first tunnel at 768 metres.

**H** cycles off, dipped and high beams. Hold **N** for a longer call. The truck and Creta have separate recordings. Set cabin colour and oncoming glare under **Driving**. Under **Graphics**, try a target FPS for adaptive resolution or change the frame limit independently.

## Take a drive

**[Play Highway Roads in the browser](https://vinamrapatelel26-lab.github.io/highway-roads/)**

Press **Enter** to set up your drive. Pick a vehicle, route, weather, traffic level and Autodrive style. Check the controls on the same screen or open the garage to see each vehicle up close.

Select a vehicle by its picture and use **View in 3D** to rotate it or change the paint. Try the Mahindra Scorpio, Tata Punch, Hyundai Creta or Tata Nano. Drive AFJAL ANSARI's five-axle Indian Truck and look for it in traffic on Indian roads. Each vehicle has a distinct synthesised engine sound. The truck combines a low exhaust rumble with mechanical clatter that changes with throttle and gear shifts. Press **N** to sound the horn. On divided roads, the driver ahead checks the other lane after you honk. They can move either left or right if there is room.

In the **Hyundai Creta**, toggle **Creta mode** on the driving screen. It starts off. Press **N** for one recorded horn call, or turn the mode on and hold **N** for repeated calls and flashing headlights. Release to restore your usual headlights. The touch horn works the same way.

On touchscreens, hold an arrow and **Gas** to drive. Hold **Brake** through a stop to reverse. Use the outlined turn arrows for indicators and the triangle for hazards. Tap the three dots for more controls. Phones start on **Balanced** graphics. Rotate for a wider view, then press the driving buttons again.

Tolls start off on every map. A day lasts 12 minutes by default. Adjust the duration or switch off **Day / night** to keep a fixed time.

The menu can open before the detailed car arrives. You'll see a lightweight car while it loads. The default BMW M4 and game files together are about 8.6 MB before transfer compression. Other cars can download in the background. Turn off **Preload cars while driving** under **Drive settings > Driving** if you're on a limited connection.

For offline play

1. Choose **Code → Download ZIP** on GitHub and extract the whole folder.
2. Open **index.html** in a desktop browser with WebGL 2 and hardware acceleration. Keep the JavaScript files together. The game works offline.
3. Press **Enter**, pick a vehicle and select **Start drive**.

Use **WASD** or the arrow keys to drive. Press **C** twice for the cockpit, **F** for Autodrive and **P** to pause. The [driving guide](GUIDE.md) covers the gearbox, mirrors, signals, custom cars and all controls.

## Three drives to try

| Route | Settings | Try this |
| --- | --- | --- |
| Ladakh | Day, two lanes, light traffic | Follow the chevrons around the mountain pass. |
| Western Ghats | Dawn, two lanes, light traffic | Pick Calm and watch the hills roll by. |
| Indian Highway | Day, four lanes, moderate traffic | Switch between Normal and Aggressive to compare overtakes. |
| New York City | Night, four lanes | Follow the avenue through five districts. Side streets are scenery. |

The other two routes are **Thar Desert** and **Konkan Coast**. A road seed lets you return to the same layout. Traffic keeps left in India and right in New York.

Autodrive holds either lane on a clear divided road. It checks the gap again before pulling out to pass slower traffic. Calm defaults to 70 km/h, Normal to 110 and Aggressive to 260. Change the active target with **I** and **K**, or take over by steering or braking.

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
| [Mahindra Scorpio](https://sketchfab.com/3d-models/mahindra-scorpio-027c4f62a76e402c8540e3e7670b583e) | [r34maxpro](https://sketchfab.com/unitygtt34) · [jsa201077](https://sketchfab.com/unityjsa7) (GLB metadata) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Tata Punch Tropical Mist](https://sketchfab.com/3d-models/tata-punch-tropical-mist-cdf0bb23de104a388942096fea6359f7) | [RahulD](https://sketchfab.com/rahuld) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Hyundai Creta](https://sketchfab.com/3d-models/hyundai-creta-67645b6f549441a786e2b4050dc0268b) | [MattDoesBlender](https://sketchfab.com/MattDoesBlender) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [BMW M5 CS](https://sketchfab.com/3d-models/bmw-m5-cs-88acabfc35c04cb2ab2cfbdcdb456df1) | [Es-star kings](https://sketchfab.com/KINGSLEY_king) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Lamborghini Huracán](https://sketchfab.com/3d-models/huracan-black-panthertm-f61f211f21c442e68fb4a1fc0cc0d6ea) | [SDC PERFORMANCE™](https://sketchfab.com/3Duae) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Indian Truck](https://sketchfab.com/3d-models/indian-truck-8c7650b96d6846de8cc54391ab16cf20) | [AFJAL ANSARI](https://sketchfab.com/afjalymail78692) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Tata Nano](https://sketchfab.com/3d-models/tata-nano-b40695a12723449dbdc5976700c8f1b6) | [BumpkinCZ](https://sketchfab.com/BumpkinCZ) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

The M4 was obtained through [lukaizj/car-mod-saas](https://github.com/lukaizj/car-mod-saas/blob/main/public/models/ATTRIBUTION.md). See [full model credits](CREDITS.md) for source links, modifications and checksums.

Each bundled car is credited under CC BY 4.0 in this release. Keep the artist credits, license links and notes about modifications with redistributed models. The game code has no separate open-source license. Vehicle names and marks belong to their respective owners.

## Development

No build step or package installation is needed. Start with [the source guide](GUIDE.md#source-layout). To run the simulation and rendering checks, use Node.js 24 and run `node test-stream.cjs`, `node test.cjs` and `node test.cjs --mobile` in the project folder. These checks use a mock browser and graphics context.
