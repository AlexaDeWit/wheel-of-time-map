/** Parts that held.test.ts found in the air on 2027-01-02 and nobody has mended yet, near by or in the simple form. The list only gets
 *  shorter: mend one, look at it from all round (docs/KITS.md, "All round") and take its name out. Never add a new model to it. */
export const KNOWN: ReadonlySet<string> = new Set(`
andor:lace-balcony cone crown strip common:arrowslit common:banner-altara-blue common:banner-altara-gold common:banner-altara-red
common:banner-andor-red common:banner-andor-white common:banner-arafel-red common:banner-arafel-white common:banner-dragon-gold
common:banner-ghealdan-silver common:banner-hung-altara-gold common:banner-hung-arafel-red common:banner-hung-arafel-white
common:banner-hung-dragon-gold common:banner-hung-ghealdan-red common:banner-hung-ghealdan-silver common:banner-hung-mayene-first-blue
common:banner-hung-mayene-first-gold common:banner-kandor-pale common:banner-kandor-red common:banner-mayene-first-blue common:banner-mayene-first-gold
common:banner-rod common:banner-staff common:charge-altara common:charge-andor common:charge-bryne common:charge-dragon common:charge-ghealdan
common:charge-kandor common:charge-mayene common:charge-seanchan common:lamplight common:lantern illianer:stocks-great-tops kandori:banner
kandori:dome-foot-lights kandori:figure-facets kandori:figure-zigzag kandori:roof-lozenge kandori:stag power:crystal-clump power:crystal-hung
ships:rope-ladder tar-valon:cat-lines tar-valon:cliff-hollows tar-valon:marble-bird tar-valon:window-small taraboner:spike tear:lost-tiles
tear:stocks-great-tops toman-head:net-rail two-rivers:peddler-wreck
`.trim().split(/\s+/));
