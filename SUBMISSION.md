# The Missing Piece

**Draw four stars. A friend plays them back. Together you make a Christmas song.**

Two friends once shared a hostel room. Now they live in different cities. They can send each other photos, but they miss having a little Christmas ritual of their own.

The Missing Piece gives two to six friends a shared 3D snow globe. Each friend contributes a memory and connects four stars. A high star rings a high bell. A low star answers with a deeper note. The game passes the melody to another friend, who has to play it back without seeing the drawing or the message. The last correct note starts a countdown across the room. The village lights up, the melodies combine, and the ornaments open into personal memories. A guided mode makes the pattern visible and slows it down. After the reveal, Memory cinema lets friends revisit their notes, photographs and voice clips together. They can download their shared song and an illustrated postcard with everyone’s constellations. Future wishes stay sealed until the following Christmas.

[Public source code](https://github.com/sachin-jeyakumar/Amazon-hackathon)

## Where AWS fits

The surprise depends on nobody opening a memory early. The Node.js server uses AWS open-source Cedar through its WebAssembly package to evaluate each player's access. It checks membership, completion and server time before returning content. During the reveal, the memory decision changes from DENY to ALLOW while the wish decision remains DENY. The demo shows both checks at 00:20 and 01:18. The recorded build uses SQLite locally. The repository also includes a deployment package for API Gateway, Lambda and private S3 storage with conditional writes.

## What we tested

Two isolated browser profiles joined one room, contributed memories and completed separate melodies. Automated checks covered the exact four notes exchanged, a photo, a synthetic audio recording, the countdown, WAV and postcard downloads, a reload and host deletion. A six-person test used five automated clients and a 320-pixel-wide browser with WebGL disabled. We also tested closing unused invitations, guided keyboard play and cinema controls. Separate policy tests exercised early access, outsiders and the future unlock date. A solo mode with simulated friends lets one person try the full experience.

## Tools and attribution

OpenAI Codex (ChatGPT) assisted with ideation, implementation, original procedural graphics, music, testing, writing and video production. Three.js renders the scene. Web Audio plays the melodies. The demonstration uses fictional memories and two automated Chrome sessions on a local server. The inset repeats Sachin’s actual drawing during Meera’s turn. The split screen shows both players’ views of the same countdown. The finale uses the postcard and WAV exported by the app. Library and font credits are in CREDITS.md.
