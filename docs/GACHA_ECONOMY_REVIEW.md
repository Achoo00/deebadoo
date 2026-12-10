# Deebadoo DP economy review

This is a local, deterministic budget check against the current code. It is not a recommendation to maximize app opens or to copy live-service game pacing. DP values are unchanged by this review.

## Current rules

- Each new habit/date completion awards **25 DP** once. Removing it claws back the same amount; re-adding it does not pay again.
- Daily login pays **100, 150, 200, 250, then 300 DP per day from day 5 onward**. A missed day resets the current streak.
- The free monthly Battle Pass awards **10 XP per new completion in the current month**. It takes 1,500 XP (150 new completions) to reach tier 30. DP rewards total **1,300 DP** across the track; tier 30 grants the season card.
- Achievements award a total of **1,050 DP once over account progress** if all seven current achievements are claimed.
- A five-card pack costs **100 DP**. A ten-pack bundle costs **900 DP** instead of 1,000.
- Dismantled copies grant rarity shards, which are separate from DP and cannot buy packs.

## Illustrative 30-day budget

Assumptions: 30 consecutive current-day login claims, one newly recorded habit completion each day in the same Battle Pass month, and all reached DP tiers claimed. This excludes one-time achievements and any clawbacks.

| Source | DP in 30 days | Notes |
|---|---:|---|
| Daily login | 8,500 | 100 + 150 + 200 + 250 + 26 × 300 |
| Habit check-ins | 750 | 30 × 25 |
| Battle Pass | 275 | Six tiers reached at 300 pass XP |
| **Total** | **9,525** | About 95 single packs, or ten 10-pack bundles (9,000 DP) with 525 DP remaining |

After the first week, login alone provides **300 DP per day**, enough for three single packs daily. With one new daily check-in, the ongoing source is **325 DP per day on average**, plus Battle Pass rewards as tiers are reached.

For comparison, the login schedule alone yields 8,500 DP in this 30-day example—85 single packs or nine discounted bundles with 400 DP remaining. Completing the full Battle Pass adds another 1,300 DP over the month, but requires 150 eligible check-ins.

## Recommendation

The playbook's former estimate of about one pull per active day does not match the current rules. Login is the dominant faucet, and the current schedule can fill the finite collection quickly depending on the loaded catalog and draw distribution. That may be intentional for a personal collector; the code alone cannot say whether it feels too generous.

Before adding more reward faucets or time-limited banners, decide whether the target is a **generous collection** or a **slower long-term collection**. If you want to assess real use, show a private local 7/30-day ledger summary by source and sink; do not add remote telemetry. Any tuning should change the login schedule first, since it dominates this example, while preserving transparent values and forgiving missed days.
