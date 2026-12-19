# The Missing Piece

**A Christmas snow globe that nobody can finish alone.**

Four friends once shared a hostel room. Now they live in different cities. They can send each other photos, but they miss having a little Christmas ritual of their own.

The Missing Piece gives two to six friends a shared 3D snow globe. Each friend answers a different memory prompt and can add a photo, a voice clip or a wish for next year. After everyone contributes, each player learns and repeats a four-note melody. The last correct note starts a countdown across the room. The village lights up, the melodies combine, and the ornaments open into personal memories. The group can download a postcard. Future wishes stay sealed until the following Christmas.

## Where AWS fits

The surprise depends on nobody opening a memory early. The Node.js server uses AWS open-source Cedar through its WebAssembly package to evaluate each player's access. It checks membership, completion and server time before returning content. During the reveal, the memory decision changes from DENY to ALLOW while the wish decision remains DENY. The demo shows both checks. This version runs locally with SQLite and does not require an AWS cloud account.

## What we tested

Two isolated browser profiles joined one room, contributed memories and completed separate melodies. Automated checks covered a photo, a synthetic audio recording, the countdown, a saved postcard, a reload and host deletion. Separate policy tests exercised early access, outsiders and the future unlock date. A solo mode with simulated friends lets one person try the full experience.

## Tools and attribution

OpenAI Codex (ChatGPT) assisted with ideation, implementation, original procedural graphics, music, testing, writing and video production. Three.js renders the scene. Web Audio plays the melodies. The demonstration uses fictional memories and a second automated client. Library and font credits are in CREDITS.md.
