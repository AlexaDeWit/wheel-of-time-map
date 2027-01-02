/** Parts that held.test.ts found in the air on 2027-01-02 and nobody has mended yet, near by or in the simple form. The list only gets
 *  shorter: mend one, look at it from all round (docs/KITS.md, "All round") and take its name out. Never add a new model to it. */
export const KNOWN: ReadonlySet<string> = new Set(`
aiel:glass-ground aiel:glass-hair aiel:glass-robe aiel:glass-skin aiel:great-bole aiel:window-great aiel:zemai-ears
altaran-inland:arch-window altaran-inland:kettle
altaran:awning altaran:coach altaran:coach-gear altaran:cups 
amadician:charred amadician:clipped-ball amadician:clipped-bear amadician:crook amadician:crook-disc amadician:gallows amadician:signal-ribbon amadician:sun-disc amadician:trophy
amadician:window-carved amadician:wreckage
andor:belvedere andor:dome-drum andor:dome-gold andor:door andor:finial andor:gallery andor:glass-field andor:glass-frame andor:glass-gold andor:glass-horses andor:glass-lances andor:glass-lion
andor:glass-pale andor:glass-queen andor:great-gong andor:great-leaf andor:lace-balcony andor:needle andor:round-court andor:streaks-round andor:tarp andor:vault-bay andor:vault-end
arafellin:chime arafellin:door-bell
aridhol:dome-collar aridhol:dome-melon aridhol:dome-onion-half aridhol:hill-bricks aridhol:hill-stones aridhol:post aridhol:post-torn aridhol:spire aridhol:tower-shaft aridhol:wall-torn
black-tower:beast-hens black-tower:dome-collar black-tower:scaffold black-tower:windmill black-tower:windmill-sails
block cone crown strip
cairhien:bunting cairhien:pier cairhien:scaffold
camp-sisters:gong-disc camp-sisters:runners camp-sisters:wagon-body camp-sisters:wagon-hoops camp-sisters:wagon-tilt
common:arrowslit common:banner-altara-blue common:banner-altara-gold common:banner-altara-red common:banner-andor-red common:banner-andor-white common:banner-arafel-red common:banner-arafel-white
common:banner-dragon-gold common:banner-ghealdan-silver common:banner-hung-altara-gold common:banner-hung-arafel-red common:banner-hung-arafel-white common:banner-hung-dragon-gold
common:banner-hung-ghealdan-red common:banner-hung-ghealdan-silver common:banner-hung-kandor-pale common:banner-hung-kandor-red common:banner-hung-mayene-first-blue
common:banner-hung-mayene-first-gold common:banner-hung-saldaea-navy common:banner-hung-saldaea-silver common:banner-illian-gold common:banner-illian-green common:banner-kandor-pale
common:banner-kandor-red common:banner-malkier-gold common:banner-malkier-white common:banner-mayene-first-blue common:banner-mayene-first-gold common:banner-rod common:banner-shienar-black
common:banner-shienar-blue common:banner-shienar-white common:banner-staff common:box common:charge-altara common:charge-andor common:charge-bryne common:charge-dragon common:charge-ghealdan
common:charge-kandor common:charge-mayene common:charge-seanchan common:lamplight common:lantern common:portcullis common:scrub
domani:door domani:gate-leaf domani:pennant domani:raker-hull domani:yew-horse
far-madding:einion
illianer:stocks-great-tops
kandori:banner kandori:coach-gear kandori:cupola-drum kandori:dome-foot-lights kandori:dome-helm kandori:door kandori:figure-facets kandori:figure-zigzag kandori:finial kandori:glaze-star
kandori:lamp-shelf kandori:mirror kandori:roof-figure kandori:roof-lozenge kandori:signal-mirror kandori:stag kandori:stair-tower-lights kandori:stall-cloth
malkieri:tower-crown malkieri:tower-tier
mayener:beacon-flame mayener:board mayener:boat-hull mayener:press-beam mayener:scrolls
ogier:chair-growing
old-stones:crane old-stones:manor-torn old-stones:stone-block old-stones:tile-rag
power:crystal-clump power:crystal-hung power:great-ball power:great-hand
saldaean:dome-collar saldaean:great-crossbow
seanchan-home:hewn-crown seanchan-home:hewn-wall seanchan-home:moon-9 seanchan-home:skirt-great seanchan-home:skirt-great-corner seanchan-home:tally
shienar:little-roof shienar:mirror shienar:mirror-frame
ships:rope-ladder
tar-valon:bell-drum tar-valon:cat-lines tar-valon:cheeses tar-valon:cliff-hollows tar-valon:lamp-post tar-valon:marble-bird tar-valon:river-crown tar-valon:scaffold tar-valon:shed-lamps
tar-valon:statue tar-valon:window-small tar-valon:wing-turret
taraboner:awning taraboner:rug taraboner:rug-figure taraboner:spike taraboner:vane taraboner:water
tear:lost-tiles tear:stocks-great-tops
toman-head:brazier toman-head:net-rail
two-rivers:catapult two-rivers:house-frame two-rivers:lucam two-rivers:peddler-wreck two-rivers:porch-rail
war:paper-roof
`.trim().split(/\s+/));
