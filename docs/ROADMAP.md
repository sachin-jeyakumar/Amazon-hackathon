# The Missing Piece · Product review

**Keep one promise.** I draw four stars, someone I miss plays them back, and together we make a song to keep.

## Release checks

Use these scenarios in order after each build. Keep an item open until both players can complete it.

| Moment | Acceptance check |
| --- | --- |
| A friend is missing | Start with three seats and two people. If the host closes invitations, only the unused seat disappears. Nobody can remove a participant, change partners mid-song or reveal a sealed memory early. |
| A friend plays without sound | Complete four notes with audio off using visible symbols and the keyboard. Repeat the same note twice. Each press gives distinct feedback. An incorrect attempt offers a retry without starting the room again. |
| A friend opens the globe again | Reload the same URL in the original browser profile. One deliberate tap plays the shared song. Close a playing voice note and verify the audio stops. |
| Everyone sees the reveal | Show each friend's stars and ornament in time with their part. Opening a memory keeps the text readable until dismissed. Voice playback requires a tap. Confirm that next year's wish stays absent from the response and downloads. |

## Next experiment

Can a returning player find an earlier globe after joining another? Test a compact list of previous globes on the same browser. Keep simulated rooms and seat tokens out of the list. The current home screen remembers the most recent real globe, so bookmark earlier rooms.

## Shipped keepsakes to regression test

1. **An encore from the same stars.** Let the group choose a slow music box or a lively bell arrangement. Keep every pitch in order. The WAV download must sound like the chosen preview. A listener should be able to recognise their four notes in either version.
2. **A postcard safe to pass around.** Offer a preview with initials and constellations only. Inspect the exported image for faces, personal text and room codes before sharing it. Keep the original globe private.
3. **A reminder for next Christmas.** Offer an optional calendar file with the opening date and a reminder to use the original browser. Include no private notes, photos or seat tokens. Test the date in two time zones. Explain that the original server and local browser data must still be available.

## Demo rehearsal

Open with the four notes. Show one friend drawing them and another playing them back. Keep both screens visible for the final note. Show Cedar denying access before the reveal, then allowing memories while wishes remain locked. Let one personal message stay on screen long enough to read. End with the saved song. Label simulated participants and staged memories clearly.

After each rehearsal, note where someone paused, what they expected and whether they could continue unaided. Prioritize a blocked player over an extra effect.

## Dec 19 verification

All four scenarios above now have implementation coverage. The automated Chrome runs checked closing one empty seat, a six-person room with concurrent actions, retrying a missed pattern, playing via number keys and viewing the slideshow on phone-sized and desktop screens. One room used a photo and a synthetic audio tone. The tests also checked that a player waiting mid-pattern keeps their place when other players finish. An independent physical-phone and human microphone trial is still outstanding.

The demo uses the two-player Room 404 story. Its final song should match the downloadable audio. Before replacing it, check the exported video, captions and sound, and verify that no private room, account or student information is present in the recording.
