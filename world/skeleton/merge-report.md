# Merge report

470 features and 119 distances from build-order, countryside, distances, far-lands, heartlands-north, heartlands-south, locations, ruins, stedding.

## Records that break the format

None.

## Ids nobody defined

- `border-andor` used by kings-crossing
- `bryne-camp-murandy` used by a distance
- `hills-of-kintara` used by river-shal
- `last-battle-hills` used by a distance
- `lugard-road` used by danabar. Perhaps great-north-road, lugard-caemlyn-road
- `rands-army-camp` used by a distance

## Ids sharing a name

- cairhien, cairhien-city
- great-north-road, lugard-caemlyn-road
- illian, illian-city
- tear, tear-city
- worlds-end, worlds-end-cliff-top

## Values that differ between files

- `altara` estimates: kept [{"pos": [-940, -1420], "pos_err": 50, "file": "corrections"}]; also null (heartlands-south)
- `amadicia` estimates: kept [{"pos": [-1330, -1330], "pos_err": 50, "file": "corrections"}]; also null (heartlands-south)
- `arad-doman` estimates: kept [{"pos": [-1620, -60], "pos_err": 25, "file": "corrections"}]; also null (heartlands-south)
- `caemlyn` size: kept {"wall_miles": 24, "src": [{"book": "Companion"}]}; also {"outer_wall_round_miles": 24, "wall_ft": 50, "area_sq_miles": 53.8, "src": [{"book": "... (distances)
- `cold-rocks-hold` type: kept town; also other (distances)
- `fal-dara` type: kept fortress; also city (distances)
- `falme` type: kept town; also city (distances)
- `four-kings` type: kept town; also village (distances)
- `ghealdan` estimates: kept [{"pos": [-1190, -1030], "pos_err": 50, "file": "corrections"}]; also null (heartlands-south)
- `great-blight` outline: kept [[-1192, 788], [-1000, 740], [-811, 690], [-475, 690], [-74, 690], [600, 700], [830, 74...; also [[-1189.0, 790], [-811.8, 690], [-475.6, 690], [-73.8, 690], [600, 700], [830, 760], [9... (heartlands-north)
- `illian` estimates: kept [{"pos": [-480, -1620], "pos_err": 50, "file": "corrections"}]; also null (heartlands-south)
- `jangai-pass` estimates: kept [{"pos": [725, -125], "pos_err": 15, "file": "corrections"}]; also [{"pos": [805, -100], "pos_err": 45, "file": "heartlands-north"}, {"pos": [630, -150], ... (heartlands-north, far-lands, distances)
- `mountains-of-dhoom` path: kept [[-1205, 830], [-1000, 835], [-795, 830], [-303, 825], [104, 825], [480, 865], [650, 86...; also [[-1599.0, 640], [-1189.0, 745], [-795.4, 785], [-303.4, 800], [110, 795], [620, 830], ... (heartlands-north)
- `murandy` estimates: kept [{"pos": [-560, -990], "pos_err": 50, "file": "corrections"}]; also null (heartlands-south)
- `river-cary` region: kept andor; also murandy (heartlands-south)
- `river-cary` path: kept [[-266.5, -680], "carysford", [-303.4, -830], [-360.8, -1060]]; also [{"near": "four-kings", "dir": "E", "miles": 100}, "river-manetherendrelle"] (heartlands-south)
- `river-erinin` path: kept [[860, 455], [560, 395], [350, 375], "field-of-merrilor", [-69.7, 385], [-77.9, 235], "...; also ["tar-valon", "aringill", "tear-city", "fingers-of-dragon", "sea-of-storms"] (heartlands-south)
- `river-manetherendrelle` path: kept ["mountains-of-mist", "forest-of-shadows", "remen", "illian-city"]; also [[-1342.3, -572], [-1252.1, -642], [-1079.9, -632], [-926.6, -800], [-747.8, -895], "il... (heartlands-north)
- `river-manetherendrelle` character: kept Trunk of the continent's largest river network; navigable for about 3,000 miles from Ma...; also White, rock-strewn and unbridged in the Two Rivers; a great trade river after the Arine... (heartlands-north)
- `river-storn` region: kept murandy; also andor (heartlands-north)
- `seanchan` bounds: kept {"E": "aryth-ocean", "W": "morenal-ocean", "N": "mountains-of-dhoom-seanchan"}; also {"E": "aryth-ocean", "W": "morenal-ocean", "N": "mountains-of-dhoom"} (far-lands)
- `spine-of-the-world` path: kept [[790, 760], [800, 450], [745, 100], [725, -140], [720, -600], "stedding-taijing", [640...; also [[880, 770], [930, 450], [930, 0], [930, -600], "stedding-shangtai"] (heartlands-north, heartlands-south); ["stedding-taijing", "stedding-kolomon", "stedding-daiting", "stedding-shangtai", "drow... (heartlands-south)
- `taien` type: kept fortress; also town (far-lands)
- `tar-valon` size: kept {"miles_ns": 10, "miles_ew": 3.5, "note": "Length nearly ten miles in New Spring 4; wid...; also {"length_miles": 10, "width_miles_range": [3, 4], "src": [{"book": "NS", "ch": 4, "note... (distances)
- `tarabon` estimates: kept [{"pos": [-1640, -1110], "pos_err": 50, "file": "corrections"}]; also null (heartlands-south)
- `tear` estimates: kept [{"pos": [230, -1420], "pos_err": 50, "file": "corrections"}]; also null (heartlands-south)
- `toman-head` estimates: kept [{"pos": [-1960, -560], "pos_err": 30, "file": "corrections"}]; also [{"pos": [-1836.8, -370.0], "pos_err": 180, "file": "heartlands-south"}] (heartlands-south)

## Conflicts the researchers recorded

- `westlands`: The novels' colour map only fits the stated distances if it is shrunk about 17% east to west (15 to 19%) / The 1997 guide's Westlands map fits the same distances at one scale, with no shrink. Suggested: Shrink the novels' map and the fan maps drawn from it, never the guide's map. The positions here already combine both.
- `tear`: Its northern border is some 800 miles from Caemlyn (secondary sources, and this file before) / The 800 miles runs from Caemlyn to Rand's army camp near the Illian border. Suggested: Resolved. Do not use 800 miles for the border.
- `baerlon`: A hundred miles or more north of Taren Ferry / The guide's map puts it about 170 miles further east than the novels' map does. Suggested: Follow the text and the novels' map.
- `far-madding`: A Windfinder guesses a spot near it is 300 to 400 leagues south of Cairhien / About 900 to 950 miles on both printed maps. Suggested: Follow the maps; the speaker is guessing.
- `canluum`: 600 miles from Tar Valon / The novel version gives no such figure. Suggested: Use only as a loose check.
- `abila`: In north Amadicia, near Amador's longitude (this file before) / About 200 miles east of Amador, 40 leagues south of Bethal. Suggested: Follow the text.
- `dragonmount`: About ten miles tall / No height in the novels, Companion or guide; only that it outtops the Spine and nobody has reached the crest. Suggested: 30,000 feet. It is a choice.
- `falme`: 3,300 miles to the Spine / About 2,900 on both printed maps. Suggested: Follow the maps; the note may be in modern miles (about 2,900 book miles), which would settle it.
- `aryth-ocean`: About 3,000 leagues (12,000 miles) across / About 11,000 modern miles (9,700 book miles); the guide's world map measures about 9,800 modern miles. Suggested: Use about 9,700 book miles; 12,000 does not leave room on the globe.
- `seanchan`: 4,000 leagues (16,000 miles) north to south / About 10,000 modern miles on the guide's own world map. Suggested: Use the map. Pole to pole is only about 10,950 book miles.
- `cold-rocks-hold`: South of Rhuidean on fan maps / The march there goes north and west from Rhuidean, and Rhuidean later lies weeks to the south. Suggested: Follow the text: Rhuidean is the southern one.
- `seanchan`: About 4,000 leagues north to south / The Guide's own world map, by its scale bar, gives roughly 8,800 miles; a globe of Earth's size is about 12,450 modern miles pole to pole. Suggested: Use about 7,450 book miles, from y 1190 in the Mountains of Dhoom to y -6250, or 54S. The printed figure cannot fit. On the Guide's world map Seanchan ends well north of the Land of the Madmen's southern coast. Read as Mercator, the only reading that fits the far south, it ends near 53S.
- `seanchan-south`: 1,500 leagues at the widest / About 5,250 miles by the Guide's map scale. Suggested: Use the text, 6,000 book miles.
- `aryth-ocean`: Nearly 3,000 leagues / 11,000 modern miles in Jordan's notes; about 10,000 miles by the Guide's map scale. Suggested: Use 11,000 modern miles (9,680 book miles). A full 3,000 leagues leaves no room for the rest of the globe. The figure is not in the novels.
- `globe`: Jordan's separate widths add up to 22,500 to 26,500 modern miles / The world is the size of ours: 24,900 round the equator, about 18,000 at Falme's latitude; the Guide's map spans about 23,600. Suggested: Keep the widths on the flat plane and wrap it at 21,900 book miles. Any globe view must be stylised.
- `globe`: Tar Valon at about 55N, reading the Guide's world map by its scale bar / About 42N, reading the same map by its pole-to-pole height. Suggested: Keep 50N, plus or minus 6 degrees. The map cannot settle it, and neither reading moves flat-plane distances.
- `land-of-the-madmen`: 750 by 500 leagues / About 5,500 by 3,250 miles by the map scale. Suggested: Use the text. The map stretches high latitudes.
- `shara`: 2,000 by 5,000 modern miles / About 3,600 wide on the Guide's world map, wider still on its Shara map. Suggested: Keep the north to south length and narrow the width, so the Morenal keeps its stated size.
- `rhuidean`: Bigger than Tar Valon, in Min's eyes / Not nearly so big as Tear or Caemlyn. Suggested: Follow TSR 24. Its buildings and open spaces are huge, which would explain the impression.
- `rhuidean`: South or southeast of the Jangai Pass / The march to the Jangai is described as westward. Suggested: Place it east of the pass.
- `qaim`: A small island southwest of Ebou Dar / One of the largest in the Sea of Storms, south of the Shadow Coast. Suggested: Follow the Companion. The Guide's text does not name it, so the wiki's source is unclear.
- `seanchan`: Extend the south eastward / Leave the 1997 shape. Suggested: Use about 7,450 book miles, from y 1190 in the Mountains of Dhoom to y -6250, or 54S. The printed figure cannot fit. On the Guide's world map Seanchan ends well north of the Land of the Madmen's southern coast. Read as Mercator, the only reading that fits the far south, it ends near 53S.
- `land-of-the-madmen`: Mad Lands is the name Jordan wanted / Land of the Madmen in the published book. Suggested: Use the published name.
- `dragonmount`: About ten miles tall. / Uncharted above 20,000 feet; several miles high at least.. Suggested: The books give no surveyed height. Use 25,000 to 30,000 ft: tallest anywhere, still believable.
- `malkier`: Golden crane on white. / Golden crane on blue.. Suggested: Novel beats companion book: use white unless a passage says otherwise.
- `caemlyn`: Wall more than 24 miles long, enclosing 53.82 square miles. / A 24-mile wall encloses at most about 46 square miles.. Suggested: Use the wall length. The area may include Low Caemlyn.
- `tar-valon`: The island is nearly ten miles long. / Eight miles long in secondary sources; about thirteen by the scale bar on the printed plan.. Suggested: Ten miles. Keep the plan's proportions, about 2.8 to 1, and ignore its scale bar.
- `tar-valon`: The plan's compass points well to the right of the island's long axis. / The roads on the same plan only make sense with north close to the long axis.. Suggested: Axis about 20 degrees west of north.
- `dragonmount`: About thirty miles or less from Tar Valon; its shadow can reach the city. / The colour map puts it nearer 125 miles away.. Suggested: Text wins. Keep it close, due west to west-south-west.
- `cairhien-city`: A perfect square. / Clearly longer north to south.. Suggested: Square.
- `eianrod`: Lies in western Cairhien. / Rand passes it marching west from the Jangai toward the city.. Suggested: East of the city.
- `caemlyn`: Outer walls grey, streaked with silver and white. / Outer wall of silver-white stone.. Suggested: Grey with streaks. Keep pure white for the Inner City.
- `malkier`: Fell in 953 NE. / Fell in 955 NE.. Suggested: 953 NE.
- `plain-of-lances`: The Companion's Plain of Lances is flat. / The novel sets it among steep, fortress-like hills.. Suggested: Grassland with isolated steep hills.
- `blightborder`: The Great Blight is nearly 600 leagues north of Emond's Field. / About 1,300 miles by the scale that fits the other stated distances.. Suggested: Use the map scale.
- `tower-of-ghenjei`: On the Arinelle above Whitebridge. / On the Shadow Coast in an old traveller's book.. Suggested: The Arinelle.
- `tear-city`: Tear is mostly built on the west bank, by one line. / Travellers from Illian must take a ferry to reach the city, and the ride east from it meets no river.. Suggested: Settled: east bank. Both scenes only work that way; the west-bank line is a slip.
- `stone-of-tear`: The Stone stands on the river. / It runs into the heart of the city, and is on the left as the ferry lands.. Suggested: Settled: northwest side, reaching from the river to the middle of the city, with its own docks.
- `tanchico`: Tanchico is at the mouth of the Andahar on Tanchico Bay. / Tanchico is about five miles up the Andahar.. Suggested: Settled: at the head of the bay, on the north shore. The guide's plan puts the ocean 3 to 4 miles past the westernmost peninsula, not 5.
- `ebou-dar`: The southern gate is called Moldine. / It is called Moldaine.. Suggested: Settled: Moldine, the novels' and both city plans' spelling.
- `malvide-narrows`: The five-mile-wide pass is the Malvide Narrows, with the Molvaine Gap beyond it. / The Molvaine Gap is the five-mile-wide main pass, with the Narrows in the foothills before it.. Suggested: Settled: the Narrows are the five-mile-wide gap; the Molvaine Gap lies beyond.
- `amadicia`: Amadicia reaches the Aryth Ocean on the south and west. / Amadicia is landlocked and stops at the River Sharia, with the unclaimed Shadow Coast beyond.. Suggested: Settled: landlocked. The Sharia runs southeast to the Eldar, not west to the sea.
- `altara`: The Eldar forms Amadicia's border with Altara for its whole lower course. / Ebou Dar and Alkindar are Altaran yet lie on the west bank.. Suggested: Settled: river border in the north, then west of the river before Alkindar.
- `mayene`: Mayene is a coastal city on a peninsula in the Sea of Storms, east of the Bay of Remara. / Godan is across the bay in Tear, and one source puts the Drowned Lands north of Mayene while another puts them east of the bay.. Suggested: Settled: Drowned Lands on the north of Mayene and round the east of the bay.
- `maerone-tear-road`: The road to Tear leaves from Maerone, across the river from Aringill. / Mat travels the eastern bank from Maerone and plans to ferry over to the Maredo plains.. Suggested: Settled: Maerone and the road are on the east bank.
- `jehannah`: Mountains of Mist are west of Ghealdan. / Mountains of Mist lie to the east.. Suggested: Settled: west. The forum post is a slip.
- `river-eldar`: Salidar is about a mile from the Eldar. / It is under three miles away.. Suggested: Settled: one to two miles satisfies both.
- `stedding-jenshin`: Spelled Jenshin. / Spelled Janshin.. Suggested: Jenshin, as in the 1997 guide's text and map index. The novels never name it.
- `tear-city`: Tear is the greatest port on the Sea of Storms. / Ebou Dar has perhaps the largest harbour in the known world.. Suggested: Draw Ebou Dar's bay largest (guide's plan: about 10 by 7 miles) and Tear's river docks busiest. The claim for Illian comes from a wiki; I did not find it in the novels.
- `falme`: Falme is the largest town of the Almoth Plain region. / Toman Head is hilly, wooded and not part of the plain.. Suggested: Settled: Toman Head is its own region west of the plain.
- `samaha`: Samaha, Tallan and Fyall are listed as towns of Ghealdan by a wiki. / They are in Altara; only Willar is in Ghealdan.. Suggested: Altara. The novels list the villages east of the Boern without naming a country.
- `malden`: The fortress is in the northeast corner, by a wiki. / It stands at the north end.. Suggested: North end.
