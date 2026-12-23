# Writing the story

A pretty film with no story is a screensaver. A simple drawing with a real story keeps people
watching to the end. Get this right before you draw anything.

## Four answers first
Write one line for each. If one is missing, there is no story yet.
| | Question | Weak | Strong |
|---|---|---|---|
| **Want** | What does the character want, that we can see them try to get? | "to be happy" | to keep the last flower alive |
| **Obstacle** | What stops them, on screen? | "it was hard" | a storm, and a battery at 4% |
| **Stakes** | What is lost if they fail? Show it before the turn. | nothing changes | the only colour in the city goes out |
| **Cost** | What do they give up to win? | nothing | his own power, to shield it |

## Build it backwards
1. **Write the last image first**: what we SEE in the final shot, with the token in it. Everything
   before it is there to earn that picture.
2. **Then the turn**: the one choice the character makes that causes the ending. Write three versions
   and throw away the first: the first idea is the one every other film had.
3. **Then the disturbance**: the thing that goes wrong or arrives. The film opens on it.
4. **Join every pair of beats with "but" or "therefore"**, never "and then". A beat that only comes
   next gets cut.
   > Pip finds a flower, BUT a storm comes, THEREFORE he covers it with his broom, BUT his battery
   > drains, THEREFORE he gives it his last power, THEREFORE the seeds live and the city turns green.
5. **No luck at the end.** A coincidence may start the trouble. It may never solve it: the character's
   own choice does.

| Part | Share | What happens |
|---|---|---|
| Disturbance | first 10% | Open inside it. No "once upon a time", no tour of the world: the picture shows where we are |
| Trouble grows | to 45% | Each try fails or costs more (but / therefore). We see what will be lost |
| The turn | 45–70% | The choice, and its cost. Name the exact line. Leave silence around it |
| Payoff | 70–92% | The choice changes the world, visibly |
| Last image | final 8% | One picture, the token changed. Stop one beat earlier than feels safe |

## The token
ONE small object that is there at the start and comes back changed at the end: a tiny flame, a broom,
a red thread, a key. Never explain it. The audience finds it, and that is the payoff.
- Tiny Diya: Deepu's small flame. Unnoticed at the start, the source of every flame at the end.
- Little Robot: the broom (cleaning tool, then umbrella in the storm, then planting tool).

## Narration rules
- **Say what the picture can't show**: a name, a reason, time passing, what someone decides. If the
  line describes the shot ("there stood a little robot", "we see the storm"), cut it or change it.
- **About a quarter of the film has no voice.** The turn and the last image play in silence or music.
  About 2.2 words per second while speaking: 30 s ≈ 50 words, 60 s ≈ 100–110, 90 s ≈ 150–165.
- 9–12 short lines for a 60 s film. **One picture per line.** If a line can't be drawn, rewrite it.
- Actions, not feelings told: "his flame held on", not "he felt brave". The face shows the feeling.
- **End on the image, not the moral.** No "and so he learned", no "remember". If the last line
  explains the story, delete it and look at what is left.
- Name the character once, early. Names any voice says well (Pip, Boo, Mia).
- Sounds as plain words ("Then, whoosh, a cold wind"), never in brackets. A pause goes in `"pause"`.
- Kids' content: no fear without comfort, no violence, a kind ending.

## Test it before you voice it
1. **Three sentences** (disturbance, turn with its cost, last image). If you can't, it isn't ready.
   > A cleaning robot finds the last flower in a grey city, and a storm comes for it. He shields it
   > with his broom until his own battery dies. In spring the cracks are green, and he wakes in the sun.
2. **Measure:** `python3 <skill>/scripts/script_check.py script.json --kind story`. It times the lines
   and flags a scene-setting first line, lines that describe the picture, told feelings, "then"
   chains, a moral at the end, and too little silence. Fix every P0; fix or defend every P1.
3. **Cold read:** give ONLY the script to a fresh reader (a subagent with no other context, or a
   person). Ask: "Tell me the story back in two sentences. Where did you get bored?" If the retelling
   misses the turn or the cost, the script does not carry them: rewrite and read again.

## The beat list
For every line and every silent beat, write what we SEE and why the shot changes:

| # | Line | Picture | Shot |
|---|---|---|---|
| 1 | (no voice) | A broom stops. One red petal in a grey street | Close on the petal, then Pip's eyes |
| 2 | Pip had swept this city for a hundred years. | Wide: tiny Pip, endless grey | Cut wide on "hundred" |
| … | | | |

## Story ideas that work
- A small, overlooked character saves the day, and it costs them something.
- Kindness to something fragile (a flower, a bird, a kitten) changes a whole place.
- A fear that turns out to be a friend (the dark, a storm, a shadow that is just an owl).
- Festivals and seasons: Diwali, Christmas, Eid, the first snow, spring.
