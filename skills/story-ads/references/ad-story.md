# The story of an ad

People skip ads and finish stories. A story ad is a short story in which the product is the turn: take
it out and the story falls apart. That is also how the brand gets remembered: as the reason for the
happy ending.

## The Story-Ad Spine (every ad, any length)
| Part | Share of a 30 s ad | Job | Rule |
|---|---|---|---|
| **Hook** | 0–3 s | Stop the thumb, open a question | Visual action + spoken line + title, all different (see `hooks.md`) |
| **On-ramp** | 3–6 s | Make the hook's promise concrete | Extends the hook's premise; no pitch, no logo yet |
| **Escalation** | 6–15 s | The problem gets worse, funnier, more specific | Rule of three: small → bigger → absurd. Each beat a new picture |
| **The turn** | 15–20 s | The product enters and *does its job on screen* | Name it once, clearly. Show the mechanism, not the menu |
| **Payoff** | 20–25 s | The world is visibly better | The same framing as the problem shot (before/after contrast) |
| **Callback / twist** | 25–27 s | A last laugh or a warm beat that echoes the hook | The peak-end rule: people remember the peak and the end |
| **End card** | last 2.5–4 s | Brand + one CTA | Wordmark/logo, 3–7 word tagline, one button, small terms line |

The **token** from story-animator still applies: one visible object in the first shot that comes back
changed in the last (in Brekko, the clock that says 5:00: an alarm at the start, breakfast time at the
end).

## Eight structures that work
Pick by the audience's awareness level and the product's job.

| # | Structure | Shape | Best for | Example logline |
|---|---|---|---|---|
| 1 | **Escalating fail → fix** (PAS as a story) | Three ever-worse attempts, then the product | Problem-aware; everyday pains | A cat's three ways to wake her human at 5 a.m., until the feeder does breakfast |
| 2 | **The fake-out** | Opens as something else (a nature documentary, a bedtime story, a heist), turns out to be about the product's problem | Unaware; scroll-stopping | "Deep in the jungle of Accounts Payable, a rare invoice hides from its owner..." |
| 3 | **The villain** | The pain, personified as a cute monster, is defeated by the product | Recurring chores, admin, bugs, mess | The Paperwork Gremlin who eats receipts meets the scanner app |
| 4 | **Before / after split** | The same moment shown twice: without and with | Solution-aware; visual products | Two neighbours, two Monday mornings |
| 5 | **Proof-first flashback** | Open on the happy result, then "it used to go like this" | Product-aware; strong outcomes | "First full night's sleep in two years." Rewind. |
| 6 | **Countdown / list** | "Three ways...", "Five things my dog did..." | Retention (people stay for #3) | "My toddler has three ways to sabotage a video call" |
| 7 | **The mascot's day** | The product as a small character who solves things | Brand building; apps and services | A tiny delivery robot that refuses to be late |
| 8 | **Underdog (David & Goliath)** | Small hero vs a big, real annoyance (a slow incumbent, a rip-off practice) | Challenger brands | Never invent the villain; the annoyance must be real |

## Awareness level → angle
(After Eugene Schwartz, via marketingskills' `awareness-headlines`.) Treat it as a hypothesis, say it
out loud, and test a second one with a hook variant if unsure.

| The viewer is... | They need | Use | The product appears | CTA |
|---|---|---|---|---|
| **Unaware** of the problem | To recognise a hyper-specific moment | Fake-out, POV, countdown | Late (60–70%) | Learn / see how |
| **Problem-aware** | A believable way out | Escalating fail → fix, villain | Middle (45–60%) | See it work / try free |
| **Solution-aware** | Why this one is different | Before/after, underdog, the mechanism shown | Early (30–45%) | Compare / demo |
| **Product-aware** | An objection answered, proof | Proof-first, the objection as the villain | First seconds | Offer / buy / book |

## Timing by length
About **2.4 words per second** of narration for ads (a little faster than a bedtime story), plus
silent comic holds.

| Length | Words | Escalation beats | Turn at | End card |
|---|---|---|---|---|
| 15 s | 30–35 | 1–2 | 6–8 s | last 2.5 s |
| 30 s | 65–75 | 3 | 14–18 s | last 3 s |
| 45 s | 95–110 | 3 + a "tried everything" beat | 22–27 s | last 3.5 s |
| 60 s | 125–140 | 3 + a reversal | 30–36 s | last 4 s |

Platforms reward short: start at 30 s. Go to 45–60 s only when the story needs it (a richer product,
YouTube, a story-arc format).

## The retention map
Before drawing, write a second-by-second list of what visibly changes. If any 1.5 s has nothing new
(a cut, a move, a pop, a gag, a caption change with a new picture), add something. Things that keep
eyes: a camera cut on a new line, a prop flying, a calendar page flipping, a reaction shot, a sound
effect with a visual (impact star, speed lines), the product's screen lighting up, hearts, a price
or number popping (only if true).

## The product on screen
- Show it **doing its job** (the feeder pouring, the app sending the invoice, the lock clicking), not
  sitting there. The viewer should be able to explain what it does after one viewing.
- Make it legible: on screen for at least 3 s in total, brand colours, its name readable once, inside the
  safe band, never cropped by the frame edge or the platform buttons.
- An app: rebuild the key screen in code inside `PhoneFrame` (big text, one action), or use the brand's
  own screenshot if they give one. Never show a UI the product doesn't have.
- Name the product once or twice in the narration, the first time at the turn.

## Three-sentence test
If you can't write the spine in three sentences, the ad isn't ready:
> Every morning at five, Miso wakes Priya up, each day more creatively. Priya gets Brekko, a feeder
> that serves breakfast at five sharp. Miso eats, Priya sleeps, and Miso still curls up on her, just
> for love now.
