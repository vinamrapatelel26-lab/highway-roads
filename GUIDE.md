# Highway Roads v13

Open index.html in a WebGL 2 desktop browser with hardware acceleration. No build or installation is needed. Press Enter, choose a vehicle and route, select Start drive, then use W to accelerate or F to try Autodrive. Sound starts after the first key press or click.

## V13 on PC

Start with **Free Drive** for automatic ignition and unlimited fuel. Under **Settings > V13**, adjust the seat, cabin lighting, high beams, graphics and simulation aids. The default key bindings are below.

| Key | Action |
| --- | --- |
| Y | Start or stop the engine |
| O | Open or close the side windows |
| H / L / T | Cycle headlights, toggle high beams or toggle fog lamps |
| Hold 1 | Flash high beams |
| Hold 2 | Service the vehicle at a pump, or use reserve fuel after running dry |
| 3 | Cycle Comfort, Sport and Track |
| 4 | Cycle navigation, vehicle condition and driving data in the cockpit |
| Hold Backspace | Look behind |
| F8 | Enter or leave Photo Mode |

**Aggressive Autodrive** defaults to 260 km/h. Set a target up to 330 km/h using I and K or Settings > Driving. A saved 165 km/h V12 default moves to 260. Other saved targets carry over. A car near its own top speed can be slower than the selected target. The controller looks for an opening on either side on divided roads and holds its passing lane when a rival closes. It still brakes for a completely blocked path. A hard impact cancels Autodrive.

**Simulation** starts with ignition off. Press Y, then F if you want Autodrive. Worn tyres reduce grip and collision damage reduces power. On Indian routes, pull into the left bay at a FUEL sign, stop and hold 2 for about 2.4 seconds. Press Y to restart. If stranded with an empty tank, stop and hold 2 for a small reserve. Speed cameras on Indian routes issue game fines. Restarting the trip clears wear, damage and fines. ABS and traction control can be switched off in Simulation. Game handling and fines are fictional.

**Vehicle setup** changes the sound and response. In the M5 CS, select Sport or Track with 3, hold W and S together at a standstill and release S to launch. Try a manual downshift in the Huracán or release the brakes on the truck. On Indian routes look for food stalls, petrol stations, work zones and tunnels. Open the windows to hear the wind and traffic. Choose a horn under Audio. The Creta keeps its recording.

**Weather and graphics** are adjustable. Choose a starting sky and enable Dynamic weather to change conditions during the drive. B cycles wiper modes. Rain can reduce grip at speed. Settings > V13 offers four presets, view distance, shadow quality, wet reflections, mirror detail, supersampling, motion blur, a frame cap and FPS display. Use native resolution first on a slower PC.

**Photo Mode** freezes the simulation. Use WASD to move, Q/E for height, Shift to move faster and the mouse or arrows to aim. Use + and - for the lens, [ and ] for time and B for weather. U hides the guide. Enter saves a clean PNG at the render resolution. Esc resumes the drive with the original weather and time.

## Touch controls

On a phone or tablet with WebGL 2, start with **Set up drive**. Landscape gives you the widest view. Phone graphics start on **Balanced**. Older Low settings move to Balanced once. If you prefer Low, select it again and the game will remember it. On touch devices the game adjusts the 3D resolution under load and resizes when you rotate the screen. Rotation releases held buttons, so press them again after turning your phone.

- Hold the left or right arrow while pressing **Gas**. Hold **Brake** through a stop to reverse.
- Use **Horn** for a pass. With Creta mode on, hold it for repeating calls and roughly 2.8 headlight flashes per second.
- Use **Boost** and **E-brake** above the main buttons. In manual mode, shift with the minus and plus buttons.
- Tap an outlined turn arrow for a signal or the triangle for hazards. Tap again to cancel.
- Tap the three dots for lights, wipers, cruise control, sound, gearbox and reset.
- Drag the road to look around. Use the camera icon to change views.

## Before you start

Select a picture to choose your vehicle. The pictures show the standard bodies. Select **View in 3D** to rotate your vehicle and preview custom paint or an imported model. The **Controls** button scrolls to the full key list. Choose the world, road layout, bends, traffic, weather, season, view, transmission and graphics quality on **Set up your drive**. The controls alongside these settings reflect your key bindings. Scroll down on smaller displays. Use **All settings** for the remaining options.

- Tolls start off on every map. Enable them on Indian four-lane roads.
- Choose a starting time. A full day takes 12 minutes of driving by default. Choose 2 to 60 minutes or switch **Day / night** off for a fixed sky. Automatic headlights follow the light and weather.
- Choose **Start on auto** to leave the starting line in your preferred Autodrive mode.
- Press **N** or touch the horn to ask the closest driver up to 68 metres ahead for space. On a divided highway they signal and move into the other lane if there is a safe gap. On an undivided road they edge over within their lane. Drivers still overtake slower traffic on their own.
- In the Hyundai Creta, **Creta mode** appears on the driving screen. It starts off and plays the recorded horn once per press. Switch it on and hold the horn for repeated calls and flashing headlights. Releasing the horn restores your headlight setting.
- Each vehicle uses its own synthesised engine profile. Use **Sound** to adjust the engine, exhaust, horn and other levels.
- The Indian Truck has a high cab, longer turning circle and heavier handling. Use a wide road and crawl speed for tight manoeuvres. The divided roads have a solid median.

## Loading in v13

The menu opens with a lightweight version of the selected car. The download indicator shows the fraction of that car file received. You can start driving before it finishes. If a download fails, keep driving or press Retry. Cars are cached locally when browser storage is available.

On Indian routes with traffic, the game loads a single copy of the Indian Truck after the selected vehicle. Nearby trucks use that model and distant trucks use simplified geometry. When online preloading is unavailable or disabled, traffic uses a basic truck until you select the detailed truck yourself.

On HTTPS, the game can preload other cars one at a time after eight seconds of driving. To use less data, disable **Drive settings > Driving > Preload cars while driving**. The game skips preloading if the browser reports data saver, cellular service or a slow connection. A local copy works without internet when you keep all the extracted files together. Use a current WebGL 2 browser with gzip DecompressionStream support for detailed cars.

## Autodrive

Choose a style using the selector next to Autodrive or go to Drive settings > Driving > Autodrive. Press F during a drive to switch Autodrive on or off. Change styles while driving. Each style remembers its own target speed when browser storage is available.

| Style | Default target | Passing behaviour |
| --- | --- | --- |
| Calm | 70 km/h | Leaves a long gap and only passes after a sustained slowdown. |
| Normal | 110 km/h | Passes slower traffic when needed and moves back when clear. This is the default. |
| Aggressive | 260 km/h | Attacks tight gaps on either side, defends against a closing rival, brakes late and requests a pass with the horn when boxed in. |

On a clear four-lane road, Autodrive holds the lane you chose. It signals to pass slower traffic and cancels the signal if the gap closes or the vehicle moves away before steering begins. After passing in the inside lane it can merge back when clear. Expect slower speeds on bends and in traffic. On two-lane roads, Autodrive needs enough room to pass and return before oncoming traffic arrives. For frequent passes, try four lanes with moderate traffic. Use I and K to change the active style's target by 5 km/h. Steering, operating the pedals or using the indicators returns control to you.

All thirteen vehicle models are included offline. Give the game a moment to load the first time you choose a car.

All thirteen community vehicle models are credited under CC BY 4.0. See CREDITS.md for model sources, modifications and terms. The game also lists credits in Garage > 3D model.

## Welcome, garage and pause

Press Enter to reach the drive setup screen. Start drive builds the selected route. The animated progress bar follows preparation of the terrain, traffic and first frame. Drive settings lets you choose the world and weather before starting.

Open Garage from the main menu or pause screen. Browse with the left and right arrow keys or the car names. Drag to rotate the 3D car and try eight paint colours. Select car applies your choice. Back discards the preview. Each car remembers its last confirmed paint when browser storage is available.

The thirteen vehicles have different bodywork, engine tones, steering response, acceleration and cockpit accents. Garage bars compare in-game behaviour. They are not measured vehicle specifications.

| Car | Design reference |
| --- | --- |
| Suzuki Swift | Suzuki Swift |
| BMW M4 | BMW M4 Competition |
| Audi RS7 | Audi RS7 |
| Honda City | Honda City 2017 |
| 911 GT3 | Porsche 911 GT3 |
| Mahindra Thar | Mahindra Thar |
| Mahindra Scorpio | Mahindra Scorpio |
| Tata Punch | Tata Punch Tropical Mist |
| Hyundai Creta | Hyundai Creta |
| Tata Nano | Tata Nano |
| Indian Truck | Five-axle Indian Truck by AFJAL ANSARI |
| BMW M5 CS | Performance sedan with launch control |
| Lamborghini Huracán | V10 with downshift crackles |

Press P or Escape to pause. Open the garage to change cars without losing your position. A slower car may reduce your speed to its limit. Main menu keeps the current drive available under Continue until you restart, change the route or close the game. Reloading keeps saved preferences but starts a new session.

## New York City and tolls

Choose Drive settings > Route > Location > New York City. This fictional avenue runs entirely through the city. It cycles through SoHo, Flatiron, Midtown, the Theater District and the Upper West Side. Look for the subway entrances, painted crossings, fire escapes, yellow taxis and buses. Try Night to see the theater signs light up. The side streets are scenery. Continue straight through the green lights. Keep right and pass on the left.

New York has no tolls on either layout. On the Indian routes keep left and pass on the right. Choose Four lanes and set Toll booths to Yes or No. Switching tolls off removes the plazas, alerts and automatic toll slowdown immediately. Two-lane roads have no tolls.

Computer-controlled drivers use individual following distances, check the gap before changing lanes and ease into braking. Quick steering inputs at speed have a softer response. A hard impact cuts cruise or Autodrive. The car stays driveable after a crash.

## Braking and collisions

Tap S to trim speed. Hold S for full braking and release it at a stop to stay in Drive. Pressure builds quickly, then bleeds off when you release the key. The nose dips and settles as weight shifts. Tyre grip is shared between steering and braking. The amber ABS readout indicates that the simulated braking force has reached the available grip. Space operates the handbrake.

Glancing contact lets you slide along a rail. A square hit can rebound. A hit near a corner can spin both vehicles, and a heavier vehicle is harder to push. Impacted traffic can strike other vehicles before trying to return to a lane. The simulation uses simplified horizontal collision boxes for vehicles, road barriers and toll islands. It has no permanent damage, rollovers or body deformation. Press R to return to your lane.

## First-person driving

Press C twice from Chase. Drag the view sideways or up and down to look around, then release to look forward. Press U to hide the game controls while keeping the instruments visible. The cockpit uses rounded dashboard trim, a moving wheel, working gauges, a route display, wipers and a painted bonnet. The driver sits on the right on Indian roads and the left in New York. The green turn arrows sit above the steering wheel in a separate strip. Use Z and X for turns or V for hazards.

The centre mirror looks directly behind you and each door mirror covers its own side of the road. Drag towards the passenger window to see the far mirror. The three rear cameras render the road, scenery and moving vehicles at a reduced resolution. They update more slowly than the main view. Choose Drive settings > Driving > Cockpit mirrors for All three, Centre only or Off. Low graphics lowers the refresh rate further.

## Free steering and reverse

Try the two-lane Western Ghats route at zero traffic to get a feel for steering. Tap A or D to make small corrections. Releasing a key lets the front wheels return towards straight ahead. Your heading is independent of the road, so you need to steer through bends and countersteer to finish a lane change. Steering while parked turns only the front wheels. U-turns need enough room. Start near the outer shoulder at walking or jogging speed. The four-lane median remains solid.

Hold S to brake. At rest, keep holding for about 0.35 seconds to select reverse. Use A or D to steer as you back up. Hold W to stop and select forward drive again. Space brakes without switching direction. In Chase and Far chase the camera swings around when reverse engages. Cockpit keeps a clear forward view and Orbit stays under your control. Press R to reset if you get stuck.

The handling uses a simplified wheelbase model with speed-dependent steering, limited grip, a slower response on loose ground and body roll. This is a game simulation. Contacts use approximate vehicle sizes and barriers.

## Models and visibility

All thirteen playable vehicles use embedded community models with animated wheels, signals, brake lights and paint. See CREDITS.md. Traffic uses simplified geometry to keep the road running smoothly. All thirteen vehicles use custom 3D interiors with shared components, model-specific dimensions, trim and badges. The cabins are stylised interpretations.

In Garage, pick a slot and open 3D model / Import GLB. Choose a self-contained, uncompressed binary glTF 2.0 vehicle under 60 MB, Y up, with the wheels resting on the ground. Embedded PNG and JPEG base colour maps work. Meshes must use triangles. Use one vehicle without surrounding scenery. The importer scales the longest horizontal axis to match the slot and centres the model. Use Turn 180 degrees if the nose points backward. Restore original removes the substitution. These actions change that slot immediately for this session, including when you leave the garage with Back. Reload to clear all imported models. No upload is required.

Custom imports use static geometry. Animations, skinning, compressed meshes and external textures are unsupported. Paint applies to materials named paint, carbody or bodywork. The thirteen bundled GLBs have individually tuned moving wheels and lamps. Custom GLBs keep the slot's performance, collision dimensions, cabin and sound.

Automatic wipers clear water during rain and snow. Press B to cycle through the modes. The road grade, available tyre grip, steering input, drive mode and weather affect acceleration and stopping distance.

## Driving features

- The four-lane layout has two lanes in each direction, a centre divider, overtaking traffic and optional toll plazas. Use the lane beside the divider to pass. Traffic signals before moving over. With tolls on, the car slows automatically on approach. Steer between the booths yourself unless Autodrive is on. Gates lift automatically. To return to the original two-lane layout, open Settings and choose Route, then Road layout.
- The 3D cockpit shows speed, gear, RPM, drive mode, route and indicators. Press C twice from chase view. The scenery uses real-time shadows and more detailed tree, glass and road materials.
- The eight-speed transmission starts in automatic. Q and E switch into manual and change gears. G switches transmission modes. A downshift is blocked if it would over-rev the engine. Reverse still uses S. Autodrive and cruise use automatic shifts while engaged. Engine, wind and exhaust sounds are synthesised in the browser. Set their levels under Audio.

## Driving controls

| Control | Action |
| --- | --- |
| W / S | Accelerate / brake and reverse |
| A / D | Steer left / right |
| Arrow keys | Alternative driving controls |
| Z / X | Left / right indicator, press again to cancel |
| N | Horn |
| B | Wipers - automatic, off, low, high |
| V / H | Hazards / headlights |
| F / J | Autodrive / cruise |
| I / K | Raise / lower the speed target by 5 km/h |
| G | Automatic / manual gearbox |
| Q / E | Shift down / up |
| Left Shift with W / Space | Boost / handbrake |
| R | Re-centre the car and refresh traffic |
| C / mouse drag | Cycle views / look around |
| P or Escape | Pause / resume |
| U / M | Hide display / mute |

Autodrive steers, follows traffic and changes lanes. Cruise maintains speed only. Press the brake to take over. Driving is arcade-style. Steering responds faster on high-speed bends. Tap the steering key for a small correction or hold it for a longer turn. Weather and tyre grip still affect cornering.

Set traffic density to zero for a quiet drive. For slower hardware use Driving, then Graphics, then Low. Reuse a route seed with the same settings to reproduce a road. Location, layout, road style and new seed reset your trip. Local browser storage keeps preferences where available.

## Source layout

- highway.js builds Indian roadside scenery and service bays.
- systems.js manages weather, cabin switches, simulation state and options.
- photo.js handles the free camera, effects and PNG export.

- index.html contains the interface and loads scripts in dependency order.
- models.js reads GLB files and draws cars. cars.js lists versioned model files. stream.js loads the selected model and manages progress, retries and background caching.
- pack-cars.py is an optional developer utility. Run it with Python and NumPy, passing the original v10 source directory, the original Suzuki Swift GLB and the Honda City 2017 GLB in that order, to rebuild the car packages.
- mirrors.js renders three independent rear views into textures on the cockpit mirrors.
- visibility.js renders rain droplets and windshield wipers.
- city.js builds city blocks, avenues, crossings and street furniture.
- autodrive.js handles driving styles, gap checks, indicators, lane changes and target speed.
- engine.js implements the WebGL renderer, materials and shadow map.
- world.js generates and recycles sections of terrain and road.
- vehicles.js builds traffic and dispatches vehicle rendering.
- fleet.js defines car models, paint, performance, wheels and additional details for nearby traffic.
- screens.js manages the menu, garage, loading stages and pause state.
- roadway.js implements the central divider, toll structures, barriers and approach logic.
- powertrain.js handles the gearbox, engine speed and Web Audio synthesis.
- dynamics.js handles steering, pedal pressure, tyre grip, body motion and the reverse camera.
- contact.js detects impacts and transfers momentum between vehicles.
- game.js handles controls and traffic.
- interior.js draws the cabin and digital instruments.
- display.js controls the camera, settings, HUD and main loop.

V13 keeps preferences from V12.1 through V12.4 and remembers the Creta mode switch. When available, it imports V12 settings and remaps the Nano and truck selections and paints. It can also import V5 through V11 preferences with tolls off. If the previously selected vehicle was retired, the garage starts with the M4.

Optional developer check using Node 24 — run `node test.cjs` for desktop driving, `node test.cjs --mobile` for touch and rotation and `node test-stream.cjs` for loading. The harness substitutes a mock DOM and graphics context.
