1. Fix the Active Tab & Divider in the Left Rail

    Right now, a horizontal divider cuts above Thu, Dec 10, 2026, making the date row look detached from Today Missions and merged with This Week's Missions. Move that divider below the date row.

    Give the active Today Missions block HSR's signature active state: bright champagne-gold title text (#E8D59E), a 3px gold left border, and a horizontal gold-to-transparent background gradient (linear-gradient(90deg, rgba(232, 213, 158, 0.22), transparent)). Right now all three tabs have the same visual weight.

2. Clean Up the Right-Hand Stone Block

    In each mission row's right block, 81 XP, the diamond icon, and 25 DP sit a bit tight above a low-contrast square checkbox.

    Either place the XP/DP rewards in a dedicated dark/tinted mini-column just to the left of the stone block (matching HSR's blue reward square), or stack them cleanly on one side and replace the faint square with a crisp white pill button (like HSR's Navigate, e.g., Complete) or a higher-contrast circular check button (1.5px #4A463E border) centered in the taupe block.

3. Unify the Cool Blue Chrome with the Warm Gold Panel

    Your main terminal shifted to a warm charcoal, ivory, and champagne-gold palette, but the top-right 0 DP badge, calendar/music icons, and bottom dock still use cool navy/cyan (#0F1A2E + bright cyan borders).

    Shifting those header buttons and the bottom dock to warm translucent charcoal (rgba(22, 22, 24, 0.8)) with subtle ivory/gold hairlines will tie the entire viewport together.

4. Remove the Outer Card Rounding Around the Header

    Notice at the very top-left and bottom-left/right corners of the main container, the rounded outer border slightly clashes with the sharp inner mission box and leaves a faint rectangular edge at the bottom.

    In HSR, the Level badge and XP bar float directly over the backdrop above a sharp-cornered (0px–2px) mission panel. Letting the Level 4 + XP header float cleanly without an enclosing outer box will fix the corner clipping and make the layout feel even lighter.