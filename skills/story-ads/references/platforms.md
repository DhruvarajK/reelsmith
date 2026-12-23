# Platforms: shapes, safe areas, captions, post copy

Platform rules and app overlays change often. The numbers here were checked in December 2026, each
with its source. Re-check the platform's own help pages before a paid campaign.

## What the platforms measured
| Do this | Effect | Source |
|---|---|---|
| The proposition is clear by 3 s; the hook is complete inside 6 s | The first 6 s carry about 90% of ad recall | TikTok Creative Codes |
| More than two shots in the first 5 s, framed tight | Part of the ABCD "attention" rules | Google ABCD |
| The brand or product is SEEN in the first 5 s, inside the scene | 1.7x (brand and message early); about +88% memory | Meta, Dec 2025; System1/TikTok 2025 |
| Never a bare logo up front | A logo alone is swiped in about 2 s | System1/TikTok 2025 |
| The brand in more than one scene | 1.8x | Meta, Dec 2025 |
| Voice plus music | 2.0x | Meta, Dec 2025 |
| The message in audio AND in text | 1.8x | Meta, Dec 2025 |
| A clear CTA, heard and seen | 1.9x | Meta, Dec 2025; Google ABCD |
| Open on suspense or surprise | +16% watch time; 1.7x view-through | TikTok/Lumen 2021 |
| Keep the setup of a joke | A punchline alone barely registers | Kantar 2024 |

The multipliers are each platform's own lift figures for ads that follow the rule. Treat them as a
ranking of what matters, not as a forecast.

## Shapes
| Placement | Shape | Pixels | Notes |
|---|---|---|---|
| Reels, TikTok, Shorts, Stories | 9:16 | 1080 × 1920 | The default. TikTok is vertical only |
| Instagram/Facebook feed | 4:5 | 1080 × 1350 | Re-frame the camera, don't crop the 9:16 render |
| Square feeds, LinkedIn | 1:1 | 1080 × 1080 | |
| YouTube, website hero | 16:9 | 1920 × 1080 | Re-frame with the world-space camera |
All 30 fps, H.264 + AAC MP4 (`render_all.sh` does this).

## Safe area (9:16, 1080 × 1920)
The apps draw over the frame: status and search at the top, the action rail on the right, the caption,
handle, music and ad button at the bottom.

| Edge | Limit | Why |
|---|---|---|
| Top | nothing to read above **y 288** | status bar, search, tabs |
| Bottom | nothing to read below **y 1248** (65% of the height) | Meta asks for the bottom 35% of a Reels ad to stay free (Meta Marketing API); captions end here |
| Sides | **x 90–990**; from y 840 down **x 120–960** | the usual safe box; the action rail takes the lower right, and the left mirrors it so centred text stays centred |

- The top and bottom are tighter than the usual organic box (y 260–1660): ads reserve more at the
  bottom. Build to these and the film is safe everywhere.
- These numbers live in ONE table, `SAFE` in `kit/text.tsx` (with the 4:5, 1:1 and 16:9 rows).
  `safeArea(width, height)` returns them scaled to the frame; `safeX(sa, y)` gives the left and right
  limits at a height. `review.py` reads the same table.
- The hook title sits at the top of the band (y ≈ 300). Captions sit at its bottom, ending by y 1248.
  Faces and the product sit between, roughly y 450–1050, so a caption never covers a face.
- Backgrounds fill the whole frame. Only decoration may sit outside the band.
- `review.py` shades these zones over the key frames (`review/<name>/safe_1.jpg`, 8 frames a page):
  red where the apps draw (top, bottom, lower right), amber for the side margins.

## Length
| Platform | Sweet spot | Notes |
|---|---|---|
| TikTok in-feed | 21–34 s | TikTok Creative Codes. Start at 30 s |
| Reels | 15–30 s | The first frame must hook |
| Shorts | 30–60 s | Under 60 s |
| Meta feed ads | 15–30 s | Most watch muted |
| YouTube in-stream | 15–30 s skippable | The brand by 5 s matters most here |
| Story arcs (organic) | 45–90 s | Only when the story earns it |
`script_check.py` notes an ad longer than 36 s and flags one past 40 s.

## Captions (build for sound on AND off)
Over 75% of Reels plays have the sound on (Meta 2024), yet 69% of people watch muted in public and
80% are likelier to finish a video with captions (Verizon/Publicis 2019). So the ad must work both ways.
- `AdCaptions`: exactly the spoken words, **1–3 words a page** (or two short rows), Nunito 800/900, 64–90 px on a 1080-wide frame, a dark stroke or shadow, the spoken word highlighted.
- Never below y 1248, never over a face or the product.
- The hook title is separate and does NOT repeat the voice. Put the brand name inside the art (the
  product's label, the end card) so it survives muted autoplay.

## Audio
- Voice plus music, always. `ad_audio.py` sets music and effects **13 dB under the voice** and prints
  what it measured; the master is **−14 LUFS, true peak −1 dB**. TikTok and Meta publish no loudness
  target; −14 is what YouTube and the music services normalise to.
- A sound on frame 0. The CTA is spoken.
- Paid ads: bake the music in (the code-made score has no licence issues). Organic posts: you may also
  post a version without music and add a trending sound in the app.
- Never use copyrighted music.

## Post copy limits
| Field | Limit |
|---|---|
| Meta primary text | ~125 characters visible (max 2,200): front-load the hook |
| Meta headline | 40 characters recommended |
| Meta text over Stories/Reels | under 72 characters |
| TikTok ad text | 80 recommended, 100 max; organic captions show ~150 |
| TikTok hashtags | at most 5 |
| Instagram caption | ~125 visible (max 2,200) |
| YouTube title | 100 max, ~70 visible; Shorts 1–5 hashtags |
| LinkedIn intro text | 150 recommended (max 600); headline 70 |

Write post copy with the same rules as the script (`persuasion-and-copy.md`): their words, one CTA.

## Disclosure and compliance
- Animated and synthetic-voice ads: follow each platform's rules for labelling made-by-machine media
  (Meta and TikTok ask during upload).
- Paid partnerships and promotions are disclosed as ads where the platform requires it.
- Kids' audiences: COPPA and "made for kids" rules on YouTube; no direct calls to buy aimed at children.
- Health, finance, alcohol and other regulated categories need the platform's policy and often legal
  review. So do comparative claims about a named competitor.
- Animated formats win early and tire fast: keep one visual style per campaign, refresh the stories.
