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
- Free exploration with five skies, a cutaway slider, launches and moving elevators

## How it works

There are no downloaded 3D models. The ship, dock, aircraft and interior are written as code in `tools/lib`, lit offline by a small ray tracer, and packed into compact binary files. In the browser, [three.js](https://threejs.org/) draws them with custom shaders, an FFT ocean and photographic skies.

| Folder | Contents |
| --- | --- |
| `src/scene` | Renderer, ocean, materials, flight operations, camera |
| `src/ui` | Globe, day grid, telegraph, drawing labels, sound, free exploration |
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

The exterior follows published dimensions and Navy photographs, with small details approximated. **The interior is an illustration, not a plan.** Voyage tracks are schematic. Where published figures disagree, the text gives the range or says so. Sources are listed on the page.

This is an independent project, not affiliated with or endorsed by the U.S. Navy or the Department of Defense.

## Credits

- Photographs: U.S. Navy, public domain, via Wikimedia Commons, credited in their captions
- Skies: [Poly Haven](https://polyhaven.com/hdris), CC0
- Coastlines: [Natural Earth](https://www.naturalearthdata.com/), public domain
- Type: Besley, Public Sans, and Routed Gothic (© 2017 Darren Embry), all under the SIL Open Font License 1.1; Routed Gothic was converted to WOFF2 without other changes. License text is in `public/fonts/OFL.txt`.
