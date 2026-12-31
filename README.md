# USS Abraham Lincoln (CVN-72)

An interactive exhibit about the aircraft carrier USS Abraham Lincoln: how she was built, what is inside, how she launches and lands aircraft, and where she has been since 1989.

**Visit: https://billypatel-commits.github.io/uss-abraham-lincoln/**

![The carrier at dusk with her name in the sky behind her](public/img/share.jpg)

## What is in it

- A real-time 3D ship you scroll through: built block by block in dry dock, floated, cut open, and flown from
- A cutaway with eleven places to visit and every compartment colored by use
- A working engine-order telegraph, a catapult launch and an arrested landing with live speed, g and distance
- Six aircraft from Carrier Air Wing Nine and a guide to the flight deck's colored jerseys
- A chart-style globe tracing her travels from 1990 to December 2026
- A day-by-day record of the 321-day deployment of 2025–26

### The atlas

**Explore the ship** opens nine full-screen models. Point at any part for its name, press `/` to search, and link straight to a model with `#atlas/<name>`.

| Model | What you can do |
| --- | --- |
| Whole ship (`ship`) | Name 32 parts, launch jets, run the elevators, change the time of day |
| Inside (`inside`) | Visit every kind of room, light up rooms by use, slide the cut |
| Pull apart (`apart`) | Lift the four layers of the ship and spread her blocks |
| Catapult (`catapult`) | Set the weight and steam, fire it, and see what a weak shot does |
| Arresting gear (`gear`) | Land a jet with the valve set right or wrong |
| Power plant (`plant`) | Ring for speed, or drop the control rods |
| Aircraft (`jets`) | Fold wings, drop hooks and light burners on six types |
| Land a jet (`land`) | Fly the approach and get graded |
| Walk the deck (`walk`) | Go anywhere on the flight deck, or ride an elevator to the hangar |

## How it works

There are no downloaded 3D models. The ship, dock, aircraft and interior are written as code in `tools/lib`, lit offline by a small ray tracer, and packed into compact binary files. In the browser, [three.js](https://threejs.org/) draws them with custom shaders, an FFT ocean and photographic skies.

| Folder | Contents |
| --- | --- |
| `src/scene` | Renderer, ocean, materials, flight operations, camera |
| `src/ui` | Globe, day grid, telegraph, drawing labels, sound |
| `src/atlas` | The nine full-screen models and the shell around them |
| `src/content.js`, `index.html` | The writing |
| `tools` | Model, sky, deck and coastline builders |
| `public` | Built assets |

```sh
npm install
npm run dev      # local site
npm run build    # production build in dist/
npm run models   # rebuild the 3D models (about a minute)
```

It needs WebGL 2. Without it, the text, globe, day grid and photographs still work.

## Accuracy

The exterior follows published dimensions and Navy photographs, with small details approximated. **The interior is an illustration, not a plan,** and the power plant is a textbook pressurized-water design, because the real layouts are not public. The catapult and arresting gear use dimensions from Navy training manuals; each model ends with a note on what is published and what is estimated. Voyage tracks are schematic. Where published figures disagree, the text gives the range or says so. Sources are listed on the page.

This is an independent project, not affiliated with or endorsed by the U.S. Navy or the Department of Defense.

## Credits

- Photographs: U.S. Navy, public domain, via Wikimedia Commons, credited in their captions
- Skies: [Poly Haven](https://polyhaven.com/hdris), CC0
- Coastlines: [Natural Earth](https://www.naturalearthdata.com/), public domain
- Type: Besley, Public Sans, and Routed Gothic (© 2017 Darren Embry), all under the SIL Open Font License 1.1; Routed Gothic was converted to WOFF2 without other changes. License text is in `public/fonts/OFL.txt`.
