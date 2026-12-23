# Comedy that sells

Funny keeps people watching and makes the brand remembered: the most entertaining ads lift memory
by about 39%, and ads that make people feel nothing convert about 27% worse (System1/TikTok 2025).
The joke must serve the story, and the story must serve the product. Kind humour only: laugh at the
situation, never at the customer.

## The comic engines (pick one main engine per ad)
| Engine | How it works | How to draw it | Example |
|---|---|---|---|
| **Rule of three / escalation** | Normal, worse, absurd. The third breaks the pattern | Same framing each time, a bigger reaction each time; a day label or counter makes the structure visible | Paw → cup → sitting on her face |
| **Deadpan narrator vs chaotic picture** | A calm, factual voice describing madness | A warm storyteller voice, short plain lines; let the picture do the joke | "Wednesday: the full sit." |
| **Literalised idiom** | Show the figure of speech for real | "Drowning in emails": an inbox flood with a snorkel | "Buried in paperwork" |
| **Personified pain** | The problem as a cute villain | A small grumpy creature that steals, hides, eats things | The Late-Invoice Gremlin |
| **The look to camera** | A character stares at the viewer: shared knowledge | Freeze, eyes to camera, one blink, a beat of silence | The cat pushing the cup while staring at you |
| **Callback** | The ending echoes the hook with a twist | Same shot as the hook, changed | The cat still wakes her, but now to cuddle |
| **Reversal / "well... mostly"** | Undercut the happy ending with a small honest flaw | One beat after the payoff | Pratfall effect: a tiny flaw makes a brand more likeable |
| **Contrast cut** | Hard cut from calm to chaos (or back) | Two keys one frame apart in `camKeys`, a sound effect on the cut | Sunny morning → rewind → dark 5 a.m. |
| **Fake-out** | The ad pretends to be something else | Documentary framing, a dramatic voice | A wildlife film about an office printer |

## Timing (where most cartoon jokes die)
- **A punchline needs its setup.** A cut with only the punchline barely registers (Kantar 2024). When
  the ad runs long, cut words and keep the three beats.
- **The beat:** leave 0.4–1.0 s of silence before a punchline and 0.6–1.2 s after an impact so the
  viewer can laugh and see the reaction. Put those pauses in `script.json` (`"pause"`), not in the art.
  Stop the music there too (a `stop` section in `beats.json`): silence is the loudest cue you have.
- **Set up, then pay off on a cut.** The setup line ends; the camera cuts or the action lands.
- **Anticipation → action → reaction.** A small wind-up before the action (the cat crouches), the action
  fast (4–8 frames), then hold on the reaction (the human's shocked face) longer than feels needed.
- **Sound sells the gag:** boing, bonk, crash, slide-whistle, record scratch. A hit lands on the
  landing frame, never more than one frame early. A build (`whoosh_in`, `riser`) is placed with
  `peak_at`, so it peaks on the cut. Effects land just before or after a word, never on it.
- **Takes:** a reaction pose that pops (`eback`) and holds; add a `SweatDrop`, an `Exclaim`, or `Impact`.
- **Squash and stretch** on landings (`squash` on the character for 6–8 frames).
- **Screen shake** for big impacts only (`shake(f, at, 14, 18)`); once per ad is plenty.

## The callback ending (the peak-end rule)
People judge an experience by its peak and its end. End the story on a laugh or a warm beat, then the
end card. A callback that echoes the hook also makes the loop work on platforms that replay: the last
story shot rhymes with the first.

## Rules
- Respect the brand's no-joke zones. Ask; when unsure, keep jokes about the situation (the cat, the
  printer, the Monday), not about money lost, health or people's bodies.
- No punching down, no stereotypes, no mocking accents. Characters from the target audience are
  shown as smart people in a silly situation.
- The product is never the butt of the joke, and the joke never makes the product look unreliable.
  A "well... mostly" flaw is about the character (the cat), not about the product failing.
- Kids may watch: no real danger, no cruelty to animals (the cup breaks; the cat is fine and smug).
- Clarity beats cleverness. If a gag needs explaining, cut it.
