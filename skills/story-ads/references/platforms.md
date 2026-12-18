# Platforms: shapes, safe areas, captions, post copy

Platform rules and UI overlays change often. These numbers come from marketingskills' `ad-creative`
and `social` references (checked late 2026). Re-check the platform's own help pages before a paid
campaign.

## Shapes
| Placement | Shape | Pixels | Notes |
|---|---|---|---|
| Reels, TikTok, Shorts, Stories | 9:16 | 1080 × 1920 | The default. TikTok is vertical only; repurposed horizontal video underperforms |
| Instagram/Facebook feed | 4:5 | 1080 × 1350 | Re-frame the camera, don't crop the 9:16 render |
| Square feeds, LinkedIn | 1:1 | 1080 × 1080 | |
| YouTube, website hero | 16:9 | 1920 × 1080 | Use story-animator's world-space camera or re-frame |
All 30 fps, H.264 + AAC MP4 (`render_all.sh` does this).

## Safe areas (9:16)
The app draws over the frame: the status and search bar at the top, the action rail (like, comment,
share) on the right, the caption, handle, music and ad button at the bottom. On 1080 × 1920 keep every
word and the product inside the area **TikTok, Reels and Shorts all leave clear: y 288–1248, x up to
888, narrowing to x ≤ 780 below y 840** where TikTok's rail widens (numbers from HeyGen's HyperFrames
vertical guide, late 2026). Ads reserve more at the bottom than organic posts, so treat this as the limit.
- `safeArea(width, height)` in `kit/ad.tsx` returns a centred version: x 192–888 above y 840 and x
  300–780 below it, y 288–1248. `safeX(sa, y)` gives the limits at a height.
- The hook title sits at the top of the band (y ≈ 300); captions sit at its bottom (two lines ending by
  y 1248); the end card content sits in its centre.
- Frame the action between them: faces and the product roughly in y 450–1050 in the shots that matter,
  so captions never cover a face. Push the camera's centre down (a larger `cy`) to lift the subject.
- Backgrounds can (and should) fill the whole frame; only decoration may sit outside the band.
- `review.py` draws these zones over your beat frames (`review/safe.jpg`) so you can see any collision.

## Length
| Platform | Sweet spot | Notes |
|---|---|---|
| TikTok | 15–35 s | Hook in the first 1–2 s; start under 30 s |
| Reels | 15–30 s | The first frame must hook |
| Shorts | 30–60 s | Under 60 s |
| Meta feed ads | 15–30 s | Most watch muted |
| YouTube in-stream | 15–30 s skippable | The brand by 5 s helps when skippable |
| Story arcs (organic) | 45–90 s | Only when the story earns it |

## Captions (sound-off)
Most social video is watched muted. `AdCaptions` follows the classic short-form recipe: a bold rounded
font, white fill, a dark outline, no background pill, 2–4 words at a time, the spoken word highlighted
in the accent colour, max 2 lines, exactly the spoken words, never inside the platform's bottom UI.
The hook title is separate and does NOT repeat the voice. Put the brand name inside the art (the
product's label, the end card) so it survives muted autoplay.

## Audio
- The voice on top; music and effects 12–15 dB under it (`ad_audio.py` reports it). Final loudness
  about −14 LUFS, true peak −1 dB (`mix.py`).
- Paid ads: bake the music in (our code-made score has no licence issues). Organic posts: you may also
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

Write post copy with the same rules as the script (`persuasion-and-copy.md`): their words, one CTA, no AI tells.

## Disclosure and compliance
- Animated and AI-voiced ads: follow each platform's AI-content rules (Meta and TikTok label AI-made
  media; mark it when asked during upload).
- Paid partnerships and promotions must be disclosed as ads where the platform requires it.
- Kids' audiences: COPPA / "made for kids" rules on YouTube; no direct calls to buy aimed at children.
- Health, finance, alcohol and other regulated categories need the platform's specific policy and,
  often, legal review. Comparative claims about a named competitor need legal review.
- AI-animation formats tend to win early and fatigue; keep one visual style per campaign but refresh
  the stories often.
