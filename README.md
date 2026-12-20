# The Missing Piece

A Christmas snow globe for two to six friends. Each friend connects four stars, seals a memory, then plays another person’s constellation by ear or by watching the lights. The higher the star, the higher the note. The last correct performance starts a shared countdown. The village lights up, the melodies join into one music box tune, and the notes become ornaments on the tree.

![The Missing Piece home screen](docs/globe.png)

[Watch the project demo](The%20Missing%20Piece%20-%20Demo.mp4) · [English captions](docs/room404.en.srt) · [Demo highlights](docs/JUDGES.md) · [Listen to the two constellations](docs/Room%20404.wav)

![Two friends’ constellations after the reveal](docs/reveal.png)

## Play with friends

After the reveal, switch between **Music box** and **Bright bells**. Save song exports the version you hear. The regular postcard includes names and visible photos. **Initials only** creates a separate card with each player’s initial and constellation. The calendar download contains a generic Christmas reminder, without a room link or private message.

For players on different networks, use the [AWS deployment package and instructions](cloud/README.md). The cloud build uses API Gateway, Lambda, S3 and Cedar. The local build stores rooms in SQLite. These two stores are independent.

## Run locally

Use Node.js 24 and npm. From this directory, run the following commands.

```sh
npm ci
npm run dev
```

Open [the local app](http://127.0.0.1:4173) in Chrome or Safari. Choose **Try a solo demo** for a four-person story with three explicitly simulated friends. Select **Leave your piece**, edit the example, then tap four stars in order or use the suggested shape. Choose **Hear it** to preview. Seal the piece, then play back the four lights you receive from Meera. The sound button controls background music. The challenge plays its own chimes and works with visual cues alone.

For real multiplayer, use two separate browser profiles, such as a normal window and a private window. Create a two-person globe in one, copy the invite into the other, then join with another name. Two tabs sharing local storage represent **the same seat**. For a lasting seat, use a regular browser profile and keep its site data.

### If someone needs a hand

- After at least two players join a room, the host can choose **Close empty seats**. This preserves every joined seat and closes the remaining invitations permanently. Review the count before confirming. If another person joins in the meantime, the server rejects the outdated confirmation.
- Enable **Guided mode** before playing the melody for slower playback with numbered notes. Use the four buttons or keyboard keys 1–4. After a mistake, replay to try again.
- Once the globe opens, choose **Play song** to hear the group performance again without a countdown, including after a reload. **Replay** restarts the countdown and reveal.

### Memory cinema

Open **Memory cinema** after the reveal for a full-screen tour. Each chapter shows the sender’s constellation and note with their optional photo and voice clip. Use the arrow keys or the on-screen controls. Playing a voice clip pauses the show. When reduced motion is enabled, the show waits for you to press play. Sealed future wishes stay off the slides.

![A fictional memory from Room 404](docs/memory-cinema.png)

### Phones on the same Wi-Fi

Stop the loopback server with Ctrl+C. On a trusted private network, run the LAN command instead.

```sh
npm run lan
```

Use the printed LAN address, then create a new globe and scan the QR on a second phone. All players need the same running server. Network isolation or a firewall can prevent access. If the Mac has multiple adapters, open the reachable LAN address on the host before creating an invitation. HTTP on a LAN usually disables microphone capture. Use localhost or HTTPS for live recording. The fallback file picker accepts short MP4, WebM or Ogg audio clips under 620 KB. Avoid private content on plain HTTP.

### Keep the world

The postcard saves a PNG with the group names, constellations and globe, including any visible photo ornaments. **Save song** exports the selected arrangement as a mono WAV file. Voices stay in the individual memories. Ask friends before sharing. To revisit, bookmark the room URL and keep the original browser profile, server origin and SQLite data. Wishes unlock at 00:00 UTC on 25 December of the following calendar year. Reload the room at that time. There is no email scheduler. The host can permanently delete the entire globe using the trash icon. A closed server is unavailable until restarted.

## How it works

- Three.js renders the original scene with generated geometry, transparent glass, snow and individual ornaments. Drag to turn it. A static image generated from this scene and accessible memory buttons support devices without WebGL 2.
- The browser scales photos to at most 800 pixels and stores a JPEG. It records up to ten seconds of audio using MediaRecorder. Each star’s row selects a bell pitch. Once everyone seals a memory, the server gives each participant the next person’s four pitches in seating order, wrapping around to the host. The full drawing and message stay sealed. Older rooms keep the original self-play rule. An original synthesis routine in src/song.js renders the group melody, harmonics, bass and coda to one audio buffer used for both playback and export.
- A Node HTTP server receives JSON over a same-origin endpoint. A single Node process handles synchronous state changes and persists each room in SQLite. Clients poll every 950 ms while waiting. The last correct answer sets a shared opening time. Device reveals may differ by a polling interval and network latency.
- **AWS Cedar** runs as WebAssembly inside the server. [The policy](rules.cedar) controls sealing, playing, reading, opening future wishes and host deletion. [The server logic](game.js) derives membership and time from server data, evaluates the policy and omits protected fields before serializing a response. Press **AWS Cedar** below the roster to inspect the two live read decisions. No cloud credentials or paid API calls are needed. The [Winter Hacks brief](https://www.wemakedevs.org/aws/winter) explicitly lists Cedar as an eligible AWS open-source project.
- The local build stores rooms on the host. Anyone with the invite can fill a vacant seat. Seat tokens are stored in browser local storage and server data. Cedar controls access through the app, but it does not encrypt the database. The server operator can read stored content. Use only consented, non-sensitive memories. There is no recovery for a lost seat. For public internet hosting, add TLS, quotas, stronger identity and recovery, backups and retention controls. Do not expose the development server directly to the internet.

## Verify

```sh
npm test
# With the app running on port 4173 and Google Chrome installed
npm run check
npm run check:group
npm run check:cinema
```

The first command checks permissions, invalid entries, early disclosure and the next-Christmas boundary. The second creates a real room across independent desktop and phone-sized Chrome contexts, records an artificial tone through MediaRecorder, attaches a picture, completes both melodies and checks memory access, download, reload and deletion. No microphone or personal photo is used in the test. The group suite combines five API clients and a touch-sized browser with WebGL disabled. The cinema suite verifies empty-seat closure, guided keyboard input, the full-screen tour, reload and deletion. Run these against a local instance with fictional rooms only.

## Credits

Original project built with OpenAI Codex (ChatGPT) for code, artwork in code, demo production, tests and writing. The demo uses fictional memories. See [credits](CREDITS.md) for library and font licensing. See [the submission draft](SUBMISSION.md) for the project narrative.

## Optional container

The Dockerfile packages the same single-process app. Mount persistent storage for SQLite at /app/data. For example, on a machine with Docker running, stop any existing process on 4173 and run the following.

```sh
docker build -t missing-piece .
docker run --rm -p 127.0.0.1:4173:4173 -v globe-data:/app/data missing-piece
```

## Recording a new demo

Use Google Chrome and FFmpeg with libass and drawtext. With the server running, record fictional participants in two separate local browser profiles. From the project directory run the following, then replace the example path with the temporary directory printed by the recorder.

```sh
project="$PWD"
node tools/record.mjs
cd /tmp/globe-video-EXAMPLE
node "$project/tools/score.mjs"
node "$project/tools/encode.mjs"
```

Run the scoring step once per take. Check relay.mp4 for timing, labels, captions, source drawing and the shared countdown before replacing the published cut. Keep private rooms out of the recording. The [judging review](docs/JUDGES.md) contains the submission checklist.

With FFmpeg and ffprobe installed, run `npm run check:demo` to check duration, audio level and stream presence. Inspect `.build/demo-cedar.jpg` manually. At 20 seconds both checks should show DENY. At 78 seconds memories should show ALLOW and wishes DENY. For a new cut, update the sample times in tools/check-demo.mjs, the image in docs, the timed captions from sub.srt and the demo highlights.
