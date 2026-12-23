# Directing: what separates a film from a moving picture

## Choose the shots
| Size | What fits | Lens | Use it to say |
|---|---|---|---|
| Extreme wide | the place, a tiny figure | 24-32 mm | how alone, how far |
| Wide | the whole body and the room | 32-40 | where everyone is |
| Medium | waist up | 40-50 | what they are doing |
| Close | the face, a little shoulder | 75-100 | what they feel |
| Detail | a hand, a lock, a light | 85-135 | look: this matters |

- **Jump at least two sizes at a cut**, or move the camera 30 degrees or more round the subject. Anything less
  looks like a mistake.
- **Stay on one side** of the line between the subject and what they look at, so left stays left.
- **Lens before distance.** For a face, stand back with 85 mm. Wide lenses close up make faces rubbery.
- Put the eyes on the upper third line. Leave room on the side they look toward. Centre someone only to say
  *trapped* or *alone*.
- **Something near, something far.** A fence post, a shoulder, a door frame, out of focus. Cheapest depth there is.
- Camera height is an opinion: eye level is fair, low is respect or threat, high is pity.

## Move the camera only for a reason
Push in: a thought is forming. Pull back: they are left alone. Pan: follow a look. Handheld (`handheld()`):
something is about to go wrong. No reason: tripod. At most a third of the shots move.
- A move that ends inside the shot ends with `EASE.arrive` (most of the way at once, a long settle). A move
  still going at the cut uses `EASE.even`, so it never slows before the cut. The default ease on everything is
  the first thing that looks amateur.
- A push-in on a face is small: 5-10% closer over the whole shot. If you notice it, it is too much.
- Never the same move twice in a row, never a move that comes back.

## Light
1. Name the source in the story (window, lantern, headlights). Put the `lamp` there.
2. **Light the side of the face away from the camera.** Shadow toward the lens gives form; light from the
   camera removes it.
3. Two colours of light at most: warm against cool, in unequal amounts.
4. Let things be dark. In each shot decide one near-black and one near-white. Hide what you can't build in shadow.
5. A light that CHANGES is the strongest storytelling tool here: headlights climbing a face, a door opening, a
   screen going off. Try to have one.
6. Haze only shows where a light passes through it. 0.01-0.03 outdoors, 0.02-0.05 for shafts in a room.

## Act
- **Order:** eyes, then lids, then head (3 frames), then shoulders (5), then arms. `perform()` does this for
  you; your job is the thoughts and their times.
- **A blink marks the end of a thought**, where a cut could fall. `perform` puts one on every change of gaze;
  switch it off (`blink: false`) for a shock or a stare. Concentrating people barely blink.
- **Anticipation:** before a big reaction the head goes the other way for 3-5 frames (`take: 1`). Without it
  a reaction looks like a slide.
- **Puppets on twos, camera on ones** (`twos(t)`): 12 poses a second is what makes it feel handmade, not floaty.
- **The reaction comes before the cut to it.** Start the look 8 frames before you cut to the face, so the cut
  lands on a face that has already changed.
- The jaw opens a frame or two BEFORE the sound (`talk()` leads by default). A listener is never frozen: small
  nods (`gesture` at 0.25) and eyes on the speaker.
- Sad: `worry` up, `open` about 0.55, `slump`, eyes down, small frown. `worry` also slants the lids, which
  still reads when a hat hides the brows. Keep the head up enough to see the face (nod under 8).
- Hope: lids open, brows up a little, lean in. Barely smile. Angry: `worry` negative, `open` 0.6.
- Less than you think. Half the pose, twice the hold.
- Never show the feeling AND say it AND play it in the music. Pick one.

## Edit
- Cut on a look, a movement, or a change of light. Say the reason out loud; if there isn't one, don't cut.
- **Uneven lengths.** Example (Last Post): 5.5 / 3.4 / 2.6 / 6.0 / 2.5 / 4.2 s. The longest shot is the one where
  nothing happens except in his head.
- Look, then what they see, then the look again, changed. That is most of cinema.
- End on the first frame, transformed. Stop one beat before it feels finished.
- Use `start` to cut the same clock from two places; overlap nothing, skip dead time freely.

## Sound
- A place never stops making sound. Lay `wind` / `room` / `night` under everything, including black.
- Let a sound arrive before its picture (the engine is heard before the headlights are seen).
- Take the sound away right before the thing that matters.
- Few sounds, exactly placed, panned to where they are on screen. Music enters after the turn, not before it.
- A hit lands on the frame the thing lands: never more than 1 frame early (up to 3 late is invisible). Write
  cue times as words (`"at": "close+0.2"`), so a recut moves the sound with the picture.
- The mix is mastered to -14 LUFS, true peak -1 dB (`foley.py` does it): the level the platforms play at.

## Words on screen
One typeface, one size, cut in, hold, fade out. Title 4-7% of the frame height. Subtitles only if someone speaks,
and ship them as an `.srt` file as well.
