# The story of an ad

People skip ads and finish stories. A story ad is a short story in which the product is the turn: take
it out and the story falls apart. That is also how the brand gets remembered: as the reason for the
happy ending.

## Build it backwards
1. **The last image first**: the world visibly better, the token changed, the brand in the picture.
2. **The turn**: the product doing its job on screen. Write three versions, throw away the first.
3. **The trouble**: three beats joined by "but" or "therefore", never "and then". Each one is worse,
   funnier and more specific than the one before, and each is a new picture.
4. **The hook last**: the most charged moment of that trouble, moved to frame 0 (`hooks.md`).

## The spine (every ad, any length)
| Part | In a 30 s ad | Job | Rule |
|---|---|---|---|
| **Hook** | 0–3 s | Stop the thumb, open a question | Open at the peak. The first payoff lands by 3 s. More than two shots in the first 5 s |
| **On-ramp** | 3–6 s | Make the hook's promise concrete | One bridge line. The brand is already SEEN in the scene (see below) |
| **Escalation** | 6–15 s | The problem gets worse | Rule of three: small, bigger, absurd. This is the setup the punchline needs |
| **The turn** | 15–20 s | The product enters and does its job | Name it once, clearly. Show the mechanism, not the menu |
| **Payoff** | 20–25 s | The world is visibly better | The same framing as the problem shot |
| **Callback** | 25–27 s | A last laugh or warm beat that echoes the hook | People remember the peak and the end |
| **End card** | last 2.5–4 s | Brand + one CTA | The CTA is spoken AND on screen. One button, a 3–7 word tagline |

The **token** still applies: one object in the first shot that comes back changed in the last (in
Brekko, the clock that says 5:00: an alarm at the start, breakfast time at the end).

## The brand: seen early, named at the turn
- **Seen in the first 5 s, inside the scene**: the brand's colour on the hero prop, the product on the
  nightstand, the mascot in the corner. Early recognition lifts memory (about +88%, System1/TikTok
  2025; brand and message in the first 5 s, 1.7x, Meta Dec 2025).
- **Never a bare logo or a title card up front.** A logo alone is swiped in about 2 s (same study).
- **In more than one scene** (1.8x, Meta Dec 2025): hook, turn, payoff, end card.
- **Named** once or twice by the voice, the first time at the turn. `script_check.py --brand` reports it.
- A story with a punchline needs its setup: a cut with only the punchline barely registers (Kantar
  2024). Do not cut the escalation to save seconds; cut words.

## Eight structures that work
| # | Structure | Shape | Best for |
|---|---|---|---|
| 1 | **Escalating fail, then fix** | Three ever-worse attempts, then the product | Everyday pains; problem-aware |
| 2 | **The fake-out** | Opens as a nature film, a heist, a bedtime story; turns out to be the product's problem | Unaware viewers. Turn within 4 s |
| 3 | **The villain** | The pain as a small monster, beaten by the product | Chores, admin, mess |
| 4 | **Before / after** | The same moment twice: without and with | Visual products |
| 5 | **Proof-first flashback** | Open on the result mid-action, then "it used to go like this" | Strong, honest outcomes |
| 6 | **Countdown / list** | "Three ways my cat wakes me up" | Retention: people stay for the third |
| 7 | **The mascot's day** | The product as a small character who solves things | Apps and services |
| 8 | **Underdog** | A small hero against a big, real annoyance | Challenger brands. Never invent the villain |

## Awareness level decides the angle
Say your guess aloud and test a second one with a hook variant if unsure.

| The viewer is... | They need | Use | The product acts | CTA |
|---|---|---|---|---|
| **Unaware** of the problem | To recognise one exact moment | Fake-out, countdown | Late (60–70%) | See how |
| **Problem-aware** | A believable way out | Escalating fail, villain | Middle (45–60%) | Try free |
| **Solution-aware** | Why this one | Before/after, the mechanism shown | Early (30–45%) | Compare / demo |
| **Product-aware** | An objection answered, proof | Proof-first | First seconds | Offer / buy |

## Length and words
In-feed ads work best at **21–34 s** (TikTok Creative Codes). Start at 30 s. About 2.4 words per
second while speaking, and at least an eighth of the ad with no voice: the comic hold, the turn.

| Length | Words | Escalation beats | Turn at | End card |
|---|---|---|---|---|
| 15 s | 28–33 | 1–2 | 6–8 s | last 2.5 s |
| 30 s | 60–70 | 3 | 14–18 s | last 3 s |
| 45 s | 90–105 | 3 + "tried everything" | 22–27 s | last 3.5 s |

Go past 34 s only when the story needs it, and say why in the script notes.

## Sound and text carry the same message
- **Voice plus music** beats either alone (2.0x, Meta Dec 2025). Most Reels plays have sound on (over
  75%, Meta 2024), yet most people in public watch muted (69%, Verizon/Publicis 2019). Build for both.
- The message is in the audio AND in text (1.8x): captions for every spoken line, the product's name
  readable in the picture, the CTA said and shown (1.9x for a clear CTA).

## The retention map
Before drawing, list second by second what visibly changes. If any 1.5 s has nothing new (a cut, a
gag, a reaction, a prop flying, the product's screen lighting up), add something. `review.py --kind ad`
measures this on the render and flags cuts that all run the same length.

## The product on screen
- Show it **doing its job** (the feeder pouring, the app sending the invoice), not sitting there. The
  viewer can say what it does after one viewing.
- On screen at least 3 s in total, in brand colours, its name readable once, inside the safe band.
- An app: rebuild the key screen in code inside `PhoneFrame` (big text, one action), or use the
  brand's own screenshot. Never show a UI the product doesn't have.

## Test it before you voice it
1. **Three sentences** (trouble, turn, last image). If you can't, the ad isn't ready.
   > Every morning at five, Miso wakes Priya up, each day more creatively. Priya gets Brekko, a feeder
   > that serves breakfast at five sharp. Miso eats, Priya sleeps, and Miso still curls up on her.
2. **Measure:** `python3 <story-animator>/scripts/script_check.py script.json --brand "<name>"`.
3. **Cold read:** a fresh reader sees only the script and answers: what is being sold, what does it
   do, where did you get bored? If they can't name the product's job, the turn is not clear.

Once the script is approved, it can also be shot as a movie-style 3D ad: the same `script.json`,
`beats.json` and time words feed cinematic-film (`cinematic-film/references/ads.md`).
