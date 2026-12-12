# Quiet Critters

Quiet Critters is a classroom sound monitor. As students work quietly, animated animals and other friends explore four illustrated worlds. The microphone runs locally.

Open **Quiet Critters.html** in Chrome or Edge for offline play, or run `npm run dev -- --host 127.0.0.1` for a local server. A school can host the contents of `dist` over HTTPS if microphone access is blocked for local files.

## Docker

With Docker Desktop or Docker Engine and Compose installed, run the following from the repository folder.

```sh
docker compose up -d --build --wait
```

Open [Quiet Critters on this computer](http://127.0.0.1:8097/) and select **Preview** to try it without a microphone. To use a different port, set `QUIET_CRITTERS_PORT` before starting Compose. Stop the container with `docker compose down`.

The container serves static files on port 8080 as an unprivileged user. Compose binds it to the local computer. For access from other computers, serve it through an HTTPS reverse proxy so browsers can enable the microphone.

## Classroom guide

1. Choose Florida Swamp, Christmas Village, Coral Reef or Outer Space. Each has 18 friends and a secret guest. Preview shows a fast round without a microphone or saved discoveries. Press **Next** to skip ahead.
2. Open the gear and choose 6, 12 or 18 friends. The first friend arrives after 2–4 quiet seconds. Later arrivals vary around the selected average. The default is 18 friends with gaps of 5–11 seconds. Existing 30-second settings switch to the new 8-second average on upgrade. You can choose 30 seconds again in the gear. A length change during play applies next round.
3. Press **Start listening** and allow microphone access. Open the gear while the class works quietly and set the volume goal a little above the typical reading. The scale is relative to the microphone. Motion and scenery effects can be switched off. The app also respects reduced motion on the device.
4. A short sneeze is fine. By default, an isolated sound under three seconds will not trigger a warning. Repeated sounds use up that allowance, which returns at one second per four quiet seconds. After a brief sound, half a second of calm confirms it was isolated. Sustained noise clears after 1.5 seconds of calm. Only time above the goal counts toward leaving. Longer noise pauses arrivals and prompts the class to use quiet voices. After ten seconds of sustained noise, the friends leave and the microphone stops. Choose **Restart** to start fresh. The gear lets you set the limit to 10, 15, 20 or 30 seconds.
5. Pause for instructions or end the round. Switching scenes starts a fresh round. A surprise guest joins the last friend. The scene stays active and the microphone keeps listening until you pause, end, or the friends leave. Try tapping the welcome characters three times, too.
6. Open **Collection** and select a scene to see who has visited. Tap any unlocked character for a closer look. Each round favors new friends.

Sound is measured on this device and is never saved or transmitted. The browser stores only preferences and discoveries. Collections stay with the browser and site where they were earned. Switching from a file to a server or clearing site data may start a new collection.

## Development

Run `npm ci` and `npm run dev`. Run `npm test` for timing and migration tests. Run `npm run check` to build and exercise the portable app with a simulated microphone using installed Google Chrome. To check the local server, run `node check.mjs http://127.0.0.1:5173/`. The production build (`npm run build`) creates the hosted site and portable HTML file.

The backgrounds and welcome illustrations were created with GPT Image. To regenerate the 76 Blender characters from the project root, run `blender -b -P art/friends.py` with Blender 5.3 and then `node art/pack.mjs`. The nine poses per character are packed into transparent WebP strips. Keep the cast order stable because each row number identifies a saved discovery. Run the production build again to include new assets.
