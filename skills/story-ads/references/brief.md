# The brief

An ad written without a brief sounds like every other ad. Ten minutes of good questions decide whether
the hook lands. (Question set adapted from marketingskills' `product-marketing` skill.)

## First, look for shared context
If `.agents/product-marketing.md` (or `.claude/product-marketing.md`) exists, read it and ask only what
is missing or specific to this ad. If it doesn't exist, create it from the answers, so the next ad and
any other marketing skill can reuse it.

## Ask in ONE message, each with a default
Push for the customer's exact words. "What's the #1 frustration that brings people to you?" beats "What
problem do you solve?" Ask "can you give me an example?" when an answer is abstract.

1. **The product in one line**, and what it does in two sentences. Price or offer if relevant.
2. **Who exactly is it for?** One specific person in one specific situation ("a freelance designer
   chasing a late invoice on a Friday night", not "small businesses").
3. **Their #1 pain, in their words.** Paste real phrases from reviews, support chats, sales calls or
   comments if you have them. What does the pain cost them (time, money, sleep, face)?
4. **What do they do today instead?** (A competitor, a spreadsheet, a cousin, nothing.) Why does it fall short?
5. **Proof we may show:** real numbers, named customers, reviews, ratings, awards. (If none: the story
   shows the mechanism instead, and we invent nothing.)
6. **The offer and the ONE action:** e.g. "Start free, no card", "20% off the first month", "Book a
   demo", "Download the app". The link or handle, and any terms.
7. **Platform and shape:** Reels / TikTok / Shorts 9:16 (default), feed 4:5, 1:1, or YouTube 16:9.
   Length (default 30 s; in-feed ads work best at 21–34 s). Paid ad or organic post?
8. **Brand:** colours (hex), logo (an SVG file if they have one; otherwise we draw a wordmark), a
   product image or app screenshots they own, the voice (3 words + one example line), words to avoid,
   and **where humour is NOT allowed** (e.g. no jokes about billing errors, health, loss).
   **What makes the brand recognisable without its logo** (a colour, the product's shape, a mascot)?
   That thing is in the scene in the first 5 seconds.
9. **Narration:** language and accent (Sarvam covers English (India) and 10 Indian languages), a voice
   feel (warm storyteller, deadpan, energetic), and whether a mascot or character already exists.
10. **Who approves it, and what did they reject before?** The hooks reel goes to that person first.
    If they have turned down an opening ("too slow", "it explains too much"), write their words down.

Defaults if they say "go": 9:16, 30 s, paid + organic, warm deadpan storyteller in English, the brand's
colours or a friendly teal/yellow, a drawn wordmark, three hook variants that open at the peak.

## The product-marketing file
Save as `.agents/product-marketing.md`:

```markdown
# Product marketing context
## Product
- One-liner:
- What it does:
- Category (the shelf people search on):
- Price / model:
## Audience
- Who it's for (one segment):
- Jobs they hire it for:
- Situations where they use it:
## Pain (their words)
- "...": source
- Cost of the problem:
- Today's alternative and why it falls short:
## Differentiation
- What only we do / why it's better:
## Objections and answers
1.
## Proof (only real, with source)
- Metric / customer / review:
## Offer and CTA
- Offer and terms:
- The one action + link:
## Brand
- Colours: primary #, ink #, accent #
- Logo file:
- Recognisable without the logo by:
- Voice (3 attributes, each with "means / doesn't mean"):
- Words we use / avoid:
- No-joke zones:
## Approval
- Who signs off the hooks reel:
- Openings they rejected, in their words:
## Learnings (from past ads)
- (date) what we tested, what won, the numbers, the sample size
```

## Switching forces (optional, for a sharper story)
- **Push:** what frustrates them about today → your escalation beats.
- **Pull:** what attracts them to you → your payoff.
- **Habit:** what keeps them stuck → a comic "tried everything" beat.
- **Anxiety:** what worries them about switching → answer it on the end card (free trial, no card,
  cancel anytime), only if true.
