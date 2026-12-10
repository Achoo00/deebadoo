# Shops, Banners, Gacha, and Loot

Applies when the game has a storefront, premium currency, or randomised rewards (gacha, packs, loot boxes). Economy *values* (rates, prices, pity thresholds) are game-design decisions; surface them as open decisions rather than inventing them.

## The banner is a stage, not a catalogue

- **Featured offer:** full-bleed art with the featured items as the visual centre.
- **One primary-styled action:** the featured pull or purchase. Other tiers (×1 / ×10, other bundles) exist but are styled subordinate.
- **Math on the surface:** odds, costs, and guarantees are printed on the screen, never behind a "details" link.
  - **Pity counter:** visible on the banner itself ("Guaranteed featured card in 23 pulls").
  - **Carryover:** if pity carries over between banners, say so on both.
  - **True cost:** where premium currency hides the price, show what a pull costs in the currency the player actually earns or buys.
- **Legal baseline:** several jurisdictions and both major mobile app stores require odds disclosure for paid random rewards, and some countries restrict paid loot boxes further. Treat disclosure as the minimum and tell the user to check current rules for their target markets.

## The pull flow

1. **Banner:** costs shown in the currency the player holds.
2. **Confirm:** one press for earned currency. Premium spend gets hold-to-confirm or an in-fiction verification (SKILL.md §5.1).
3. **Ceremony:** rarity before identity. Telegraph the tier, hold a beat, then reveal, with escalation by rarity (SKILL.md §5.2).
4. **Multi-pull summary:** every result in one grid, sorted by rarity, with "new" marks and duplicates labelled with what they became.
5. **Return:** back to the banner with the pity counter updated.

Additional requirements:

- **Skip:** "Skip" jumps straight to the summary. Results are committed before any animation.
- **Duplicates:** never silent. State at the reveal what the duplicate converted into (shards, an upgrade, dust).
- **History:** a pull history log is reachable from the banner.

## Currencies

- **Fixed positions:** currencies sit in fixed hub positions and never move between versions.
- **Distinguishable:** earned and premium currencies differ by shape *and* colour.
- **Limit:** show at most about three currencies at once. If more exist, the design has a currency problem; flag it.
- **Divisible bundles:** bundle sizes divide cleanly into pull costs. Packs that leave awkward leftovers, pushing a second purchase, are a dark pattern.

## Anti-patterns

- **Hidden Math:** odds or pity behind links.
- **Fake urgency:** countdown timers on the hub, and "only today!" offers that recur weekly.
- **Unexplained value badges:** "Best value!" with no per-unit math beside it.
- **Spend opacity:** no way for the player to see what they have spent. Offer a spend history; whether to add spending limits is a decision to surface.
- **Banner churn:** limited banners so short that missing one feels like a loss. Banner length is an economy decision; flag the pressure it creates.
