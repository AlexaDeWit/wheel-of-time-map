"""Level 0 shape of the world, drawn by hand through the solved positions.

Points are [x, y] in book miles, or P(id, dx, dy) for "this far from a place", so
the drawing follows a place that is solved again. The books give few coastlines
and river courses. Whatever they don't give is a guess here, and is marked so.
"""
import json
from pathlib import Path


def P(i, dx=0.0, dy=0.0, *rest):
    return (i, dx, dy, *rest)


# ---- Hand moves -------------------------------------------------------------------------------
# Places whose own statements leave them loose, set where the drawn rivers and roads need them.
MOVE = {
    # Houses, farms and inns that stand by themselves. Most of the books' words for where they are fit a whole country.
    "tellaens-manor": ([-1445, -70], "Among the pine hills in the east of Arad Doman. Which hill isn't told.", 120),
    "osanas-hunting-lodge": ([-1610, -190], "Deep in a forest of Arad Doman, some hours' ride from any road. We put it in the south, as lords from both sides of Almoth Plain meet there.", 200),
    "amadician-royal-lodge": ([-1396, -1396], "By an old road that trade has left, a few miles north of a tangle of mountains. We take those for the hills at the head of the Shadow Coast.", 80),
    "jumai-estate": ([-1200, -1266], "Amador is two days away to the west. Mountains should rise a few leagues north of here, but on our map none come so near to Amador, so we kept to the days.", 100),
    "amadician-manor": ([-1239, -1286], "A few miles from the road, seen from a coach on the last stretch before Sienda.", 15),
    "marriage-knife": ([-1078.6, -1544.9], "On the road south, a day's ride short of So Tehar. Salidar should be three days behind, but on our map it is farther than that.", 30),
    "almoth-plain-village": ([-1712, -560], "The Whitecloaks who stop here are about to ride on to Toman Head, so we put it in the west of the plain.", 80),
    "star-juggler-village": ([-1984, -572], "Past Atuan's Mill, and two days short of Falme.", 25),
    "two-rivers-sickhouse": ([-1225.3, -600.1], "In the Westwood, past the split oak that is a mile from the village. How far past isn't told.", 2),
    "grinwell-farm": ([-473, -737], "Near the Caemlyn Road, a short day's walk before Arien.", 30),
    "caemlyn-road-farm": ([-278.6, -721.0], "Beside the road between Market Sheran and Carysford, where farms stand close together.", 10),
    "wild-boar-village": ([-287, -783], "Past Forel Market, with about a week of snowy road still to go to Caemlyn.", 30),
    "blight-border-towers": ([600, 689], "On the Border north of Fal Dara, a morning's ride from it.", 10),
    "shienar-farm": ([592.5, 661.5], "By the road near Fal Dara.", 8),
    "erinin-hamlet": ([552.0, 394.0], "On the north bank of the upper Erinin, where the riders from Fal Dara cross.", 30),
    "saldaea-farm": ([-834, 606], "South of Maradon, where the land is best for horses. No book shows such a farm, so the spot is ours too.", 100),
    "kinslayers-dagger-portal-stone": ([306, -95], "On the lower slopes of the north side of the mountains. Tremonsien is about two days' ride away, on the other side.", 40),
    "tar-valon-farm": ([8, -6], "Beyond the bridge towns. Farms cover most of the land here.", 10),
    # Ruins that the books only tell of in passing.
    "caemlyn-road-hill-fort": ([-991, -461], "In the forest a few days' walk east of the Arinelle. Which hill isn't told.", 40),
    "leaning-tower-oak": ([-972, -468], "In the same forest as the hill fort, and further east.", 40),
    "hardan-manor": ([523, 385], "Less than a day's ride south of the upper Erinin.", 45),
    "portal-stone-hardan": ([518, 372], "Less than a day's ride south of the upper Erinin, a little beyond the dead manor.", 45),
    "tremonsien-statue": ([270.9, -217.4], "On the way down from Kinslayer's Dagger, an evening's ride short of Tremonsien.", 36),
    "coremanda-arch": ([-231.2, -722], "In sight of the road from Caemlyn to Tar Valon. How far along the road isn't told.", 60),
    "mountains-of-mist-ruins": ([-1312, -1003], "In high valleys some days north of Jarra.", 60),
    "shiotan-queen": ([-856, -1628], "On the way up to a pass from a high valley at the east end of the Venir Mountains, which run on west almost to Ebou Dar.", 40),
    "altara-column-forest": ([-1042.5, -1691.6], "On the track from Ebou Dar's side to the farm in the hills, some way before it.", 15),
    "altara-statue-head": ([-905, -1215], "Somewhere in forested hills between Caemlyn and the far side of Altara. We read them as those of northern Altara.", 150),
    "maredo-stone-face": ([-417, -1813], "In the hills past the marsh, some hours' ride by night from Illian.", 20),
    "shadar-logoth-waygate": ([-1047.8, -444.4], "On one of the great squares of Shadar Logoth."),
    "al-thor-farm": ([-1228.3, -602], "The farm lies in the Westwood, a cart ride west of Emond's Field, among woods not far off the Quarry Road. Perrin, riding north, crosses the road before he reaches it, so it should stand on the north side. No distance from the village is told. About six miles fits Rand dragging his father to the village within one night.", 5),
    "aybara-farm": ([-1212.6, -604.3], "East of Emond's Field and almost at the Waterwood, more than half a day from the village on foot. Nearly ten miles of farm tracks is our reading of that. Whether it lies north or south of due east isn't told.", 6),
    "al-seen-farm": ([-1225.3, -591.9], "Riders who leave the Westwood four or five miles north of Emond's Field in the early morning, and keep clear of the North Road, are here about midday. They reach Watch Hill before dark.", 4),
    "maerone": ([29.3, -743], "On the Cairhienin bank, facing Aringill, at the mouth of the Alguenya."),
    "aringill": ([25, -742], "On the Andoran bank of the Erinin, facing Maerone."),
    # Bridge towns, where the bridges of the Tar Valon model end.
    "luagde": ([2.05, 2.85], "At the outer end of its bridge."), "daghain": ([3.0, .75], "At the outer end of its bridge."), "osenrein": ([3.45, -1.7], "At the outer end of its bridge."),
    "alindaer": ([-2.45, -2.8], "At the outer end of its bridge."), "darein": ([-2.9, -.1], "At the outer end of its bridge."), "jualdhe": ([-2.5, 2.45], "At the outer end of its bridge."),
    "dorlan": ([45, -6], "East of Tar Valon. The village is small and remote, and Gawyn needs days of hard riding to get from it to the camp of the rebels. Its distance is our guess.", 25), "eldone-market": ([12, -10], "Near Tar Valon."),
    # Altara and the Eldar, spread along the river and the Great North Road in their stated order.
    "boannda": ([-985, -1255], "Where the Boern joins the Eldar, somewhat less than halfway down the river from Samara to Salidar. A ship takes two days to it and a little over two more to Salidar.", 40),
    "salidar": ([-1041, -1328], "About a mile from the east bank of the Eldar."),
    "so-eban": ([-1042, -1345], "East bank of the Eldar, just below Salidar."), "mosra": ([-1045, -1366], "East bank of the Eldar, below So Eban."),
    "sehar": ([-1050, -1411], "Near Cormaed and the Eldar."), "cormaed": ([-1058, -1420], "On the Eldar between Salidar and Alkindar."),
    "alkindar": ([-1075, -1500], "Great North Road order, west bank of the Eldar."), "coramen": ([-1071.5, -1499], "Great North Road order, east bank of the Eldar, facing Alkindar."),
    "londaren-cor": ([-1021, -1469], "By the road north, past Runnien Crossing. Wagons that make two or three leagues a day reach the ruins four days out of Jurador.", 25), "so-tehar": ([-1079, -1585], "Great North Road order."),
    "weesin": ([-1062, -1676], "Great North Road order, near Ebou Dar."), "jurador": ([-1047, -1493], "East of Coramen, on the road north. The show reaches it on the third day from the river. Mat rides almost to the river between noon and sunset, and is back in the small hours.", 15),
    "runnien-crossing": ([-1038, -1485], "A short day by wagon up the road from Jurador, less than four leagues.", 15), "maderin": ([-1004, -1454], "Up the road from Jurador, about a week by wagons that make two or three leagues a day.", 30),
    "malvide-narrows": ([-762, -1175], "A gap five miles wide in the Damona Mountains, on the road from Ebou Dar to Lugard. Two days out of Maderin the mountains are still three hundred miles off.", 50), "molvaine-gap": ([-735, -1140], "On the far side of the Damona Mountains from Malvide Narrows, before the border of Murandy.", 50),
    "remen": ([-690, -1085], "On the Manetherendrelle, on the road to Lugard."),
    "malden": ([-900, -1200], "Between the Eldar and the Damona Mountains, in the north of Altara. Perrin's scouts put it nearly forty miles north-east of his camp at Brytan.", 50),
    "brytan": ([-927, -1229], "Nearly forty miles south-west of Malden.", 50), "so-habor": ([-938, -1239], "South and west of Perrin's camp at Brytan, a day or a little less away by cart.", 50),
    "kins-farm": ([-1045, -1695.5], "A few miles north of Ebou Dar and a little east, across the river from it. Riders who come out some miles north of the city reach it in under two hours, and the city is just out of sight from the hill above it.", 8), "ebou-dar": ([-1052, -1706], "At the mouth of the Eldar."), "ebou-dar-waygate": ([-1055, -1690], "Near Ebou Dar, on land."),
    "nor-chasen": ([-930, -1693], "On the coast east of Ebou Dar."),
    "willar": ([-1055, -985], "On the Jehannah Road, east of the Boern."), "samaha": ([-882, -1038], "On the Jehannah Road. We read the book to mean that Samaha, Tallan and Fyall are passed in one day's hard ride.", 60),
    "tallan": ([-862, -1045], "On the Jehannah Road, between Samaha and Fyall.", 60), "fyall": ([-822, -1057], "On the Jehannah Road, a day's hard ride or less from Samaha.", 60),
    "raens-camp": ([-905, -508], "Three days on foot south and east of the river below Shadar Logoth, towards the statue of Artur Hawkwing. The band moved on a little every day.", 40),
    "two-rivers-camp": ([-1216.5, -612], "South of Emond's Field, where Perrin rides for some hours and comes back northward (TSR 40 to 42). The exact spot is ours.", 15),
    "almizar-camps": ([-1363, -1380.6], "In the fields round Almizar. They are all about the town, and only the north is known to hold something else, a field for raken.", 2),
    "ebou-dar-camps": ([-1055, -1701.6], "Outside Ebou Dar, we think to the north, where travelers arrive.", 6),
    "show-sienda": ([-1237.3, -1291.4], "In a clearing by the road, more than five miles west of Sienda. Which clearing is ours.", 3),
    "show-samara": ([-1026.97, -1201.83], "Half a mile from the walls of Samara, where the governor lets menageries set up. On which side is ours.", 1),
    "show-ebou-dar": ([-1052.61, -1701.55], "About two miles north of the city, on the west of the Great North Road, which is a hundred paces from the banner.", 1),
    "show-jurador": ([-1047.5, -1493.07], "Beside the road, outside the gates of Jurador. On which side is ours.", 1),
    "show-runnien-crossing": ([-1038.29, -1485.41], "In a clearing by the small river at Runnien Crossing. Which side of it is ours.", 1),
    "show-maderin": ([-1004.33, -1454.52], "In a pasture beside the road, outside Maderin. Which pasture is ours.", 1),
    "salidar-camp": ([-1040.1, -1327], "In the woods round Salidar, most of it north of the village and back from the river. How far off is ours.", 2),
    "mist-camp": ([-1292, -1024], "High in the Mountains of Mist, some days on horseback north-west of Jarra. The exact spot is ours.", 50),
    "bethal-camp": ([-1096.6, -1145.2], "North of Bethal, about a league past the ridge that looks down on the town, and well back from the road. The exact spot is ours.", 4),
    "abila-camp": ([-1085.5, -1300.6], "In the forest outside Abila, near enough to ride there and back in a morning. Which way it lies is ours.", 10),
    "brytan-camp": ([-926.78, -1228.95], "In the fields of Brytan, with the village's few houses close by on the far side from the Aiel. Which fields they are is ours.", 50),
    "siege-tar-valon-road": ([-236.14, -732.44], "Astride the road to Tar Valon, a couple of miles from Caemlyn and behind a fold of the land that hides it from the walls. How far off that is exactly is ours.", 2),
    "siege-erinin-road": ([-231.3, -739.3], "Astride the road to the Erinin, on the far side of the ridge that crosses it east of the city (KoD 32). How far beyond the ridge is ours.", 6),
    "siege-far-madding-road": ([-236.26, -745.8], "Astride the road to Far Madding, since the book says that the camps cover every road and every gate. How far down the road it lies is ours.", 6),
    "siege-caemlyn-road": ([-244.18, -735.31], "Astride the Caemlyn Road, which comes in from Whitebridge. The book says that the camps cover every road and every gate. Which of them lies where is ours.", 6),
    "siege-west": ([-245.3, -738.9], "Before the western gate. The book says that the camps cover every road and every gate. Which of them lies where is ours.", 6),
    "siege-north": ([-240.7, -732.52], "Before the northern wall, which was attacked again and again. Where the men who did it had their camp is ours.", 6),
    "siege-south-east": ([-232.7, -743.3], "Between the camps on the roads to the east and south. The book counts eight and doesn't place them one by one, so this spot is ours.", 6),
    "siege-south-west": ([-242.6, -744.6], "On the longest stretch of wall without a road. The book counts eight camps and doesn't place them one by one, so this spot is ours.", 6),
    "jehannah-road-camp": ([-918, -1040.5], "A short way from the Jehannah Road, a week out of Malden. The exact spot is ours.", 50),
    "sword-arm-camp": ([-1084.753, -977.947], "Beside the stone arm with the sword.", 60),
    "malden-camp": ([-900.39, -1200.15], "All round Malden, a mile and more from its walls on every side. Which side of the town Sevanna's tent is on is ours.", 50),
    "malden-windmills": ([-897.08, -1198.83], "On the second ridge east of Malden, where the aqueduct crosses it on its way from the lake. How far that is, is ours.", 50),
    "rebel-snow-camp": ([-545, -915], "In the north of Murandy, a long morning's slow ride south of a lake where the nobles of Andor and Murandy came to talk. The exact spot is ours.", 40),
    "rebel-lake": ([-546, -903], "A long morning's slow ride north of the sisters' camp, and near enough to Andor for nobles of both lands to come. The exact spot is ours.", 40),
    "rebel-siege-camp": ([-7.7, -4.2], "Halfway between Tar Valon and Dragonmount, where the plain is still level. We measure from the walls to the foot of the mountain.", 2),
    "sidon": ([-1110.5, -969], "On the west bank of the Boern, where the road crosses."), "amahnrukane-hand": ([-1085, -978], "By the Jehannah Road."), "jarra": ([-1262, -1085], "At the foot of the Mountains of Mist, near the Amadician border."),
    # Amadicia and Tarabon
    "mardecin": ([-1369.7, -1262.5], "A few miles inside Amadicia, the first village on the road to Amador. A coach that leaves it in the daytime and drives till midnight passes Amador the next day.", 30), "nassad": ([-1440, -1318], "In Tarabon, just across the Amadician border, on an old trade road well south of the one in use now.", 40), "serana": ([-1490, -1195], "Between Elmora and the Amadician border.", 60),
    "elmora": ([-1595, -1145], "About halfway from Tanchico to Amador."), "alcruna": ([-1470, -850], "In the north-east of Tarabon, south of Almoth Plain."), "sienda": ([-1232, -1290], "Sixty miles east of Amador."),
    # Murandy and Andor
    "blinders-peak": ([-470, -950], "Peaks of Murandy, set apart from each other."), "favlend-mountain": ([-420, -1010], "Peaks of Murandy, set apart from each other."), "mount-sardlen": ([-630, -1004], "Within an hour or two of Hinderstap.", 60),
    "hinderstap": ([-637, -992], "Just past Mount Sardlen, twenty leagues south-west of Trustair. Trustair is in the north of Murandy, so we put Hinderstap there too.", 60), "trustair": ([-580, -935], "In the north of Murandy, among hills, twenty leagues north-east of Hinderstap.", 60),
    "forel-market": ([-312, -806], "South-west of Caemlyn, we think. Elayne's party is more than halfway to the city here, and the manor they set out from is two weeks from it.", 50), "damelien": ([-352, -822], "Between Elayne's manor and Forel Market.", 60), "buryhill": ([-368, -808], "Between Elayne's manor and Forel Market.", 60),
    "danabar": ([-330, -800], "In Andor, some way from the Lugard road."), "artur-hawkwing-statue-ruin": ([-483, -690], "Well north of the road between Whitebridge and Caemlyn. We take it for the stedding where Loial rests, which is fifty miles or more out of his way.", 40),
    # The Borderlands
    "camron-caan": ([515, 605], "Shienaran forts near the Blightborder, strung along it."), "fal-sion": ([640, 694], "Shienaran forts near the Blightborder, strung along it."), "mos-shirare": ([700, 690], "Shienaran forts near the Blightborder, strung along it."),
    "herots-crossing": ([600, 715], "In Malkier."), "fal-eisen": ([300, 440], "In the west of Shienar."),
    "heeth-tower": ([-300, 684], "Kandori border towers, strung along the Blightborder."), "barklan-tower": ([-330, 672], "Kandori border towers, strung along the Blightborder."),
    "farmay-tower": ([-200, 680], "Kandori border towers, strung along the Blightborder."), "rena-tower": ([-295, 689], "Kandori border towers, strung along the Blightborder."),
    "harad-dakar": ([330, 270], "Hardan's ruined capital, south of the upper Erinin."),
    "tarwins-gap": ([690, 772], "Where the Spine meets the Mountains of Dhoom."), "niamh-passes": ([793, 505], "Source of the Erinin."),
    "thakandar": ([314.6, 1144.1], "The valley that runs east from the foot of Shayol Ghul, which stands at its west end. We put its middle eight miles from the peak: no length is given.", 32),
    # The Spine and what stands by it
    # Stedding that the books only place by a river or a border.
    "stedding-leitiang": ([-790, 285], "In the forests north of the River Ivo, which is not drawn yet.", 150), "stedding-shamendar": ([-690, 105], "In the forests north of the River Ivo, which is not drawn yet.", 150),
    "stedding-taishin": ([-770, 215], "In the forests north of the River Ivo, which is not drawn yet.", 150), "stedding-tsochan": ([-845, 95], "In the forests north of the River Ivo, which is not drawn yet.", 150),
    "stedding-mintai": ([-1284, 8], "In the mountains above the River Dhagon, just north of Arad Doman. We take those for the north end of the Mountains of Mist.", 60), "stedding-wenchen": ([-1268, 88], "In the mountains above the River Dhagon, just north of Arad Doman. We take those for the north end of the Mountains of Mist.", 60),
    "abandoned-stedding-arafel": ([265, 681], "On the edge of the Blight in Arafel.", 150), "abandoned-stedding-arad-doman": ([-1465, -105], "In the forests of Arad Doman.", 200),
    "stedding-sherandu": ([-450, 745], "The Blight swallowed it long ago as it marched south, so it lies in the Blight north of the Borderlands.", 250), "stedding-chandar": ([120, 735], "The Blight swallowed it later than Sherandu as it marched south, so it lies in the Blight north of the Borderlands.", 250),
    "stedding-qichen": ([770, 700], "North end of the Spine."), "stedding-sanshen": ([785, 640], "North end of the Spine, apart from Qichen."),
    "stedding-taijing": ([632, -985], "In the southern Spine."), "stedding-kolomon": ([645, -1060], "Between Taijing and Daiting."), "stedding-daiting": ([655, -1180], "North of Shangtai."),
    "stedding-cantoine": ([570, -985], "West of Taijing, north of the Iralell."), "stedding-shangtai": ([652, -1262], "East side of the Spine, level with Haddon Mirk."), "stedding-shangtai-waygate": ([652.8, -1260.7], "Just outside the stedding."),
    "caemlyn-waygate": ([-237.4, -737.8], "In the New City, which has grown over the old Ogier grove outside the walls of the Inner City. Which part of the New City is a guess.", 3), "tsofu-waygate": ([288.5, -344], "Just outside the stedding."), "jangai-pass": ([738, -110], "Just south of Kinslayer's Dagger."),
    "chaendaer": ([1011.4, -268.9], "The mountain on the west side of Rhuidean's valley. Rand walks down from it to the city in the later part of an afternoon.", 15), "imre-stand": ([985, -238], "A day by wagon north-west of Rhuidean."),
    "cold-rocks-hold": ([862, -84], "Twelve days by wagon north-west of Rhuidean."), "comarda-hold": ([845, -60], "North-west of Cold Rocks."),
    # The west and the south
    "atuans-mill": ([-1960, -565], "East of Falme on Toman Head."), "abandoned-stedding-toman-head": ([-2042, -540], "In the low mountains along the north of Toman Head. We put it within a day's ride of Falme, because Suroth is carried to its Waygate in a litter and means to be back before she is missed.", 20), "toman-head-waygate": ([-2041.6, -540.3], "Just outside the abandoned stedding, by our reckoning within a day's ride of Falme.", 20),
    "katar-waygate": ([-1375, -298.9], "Outside Katar, on the side where the land begins to rise.", 10), "natrins-barrow": ([-1375, 40], "Within sight of the Mountains of Mist, east of Bandar Eban."),
    "illian-waygate": ([-439.7, -1841.1], "Outside Illian, as the groves were. We chose the side with no road.", 10), "godan": ([545, -1636], "On the west shore of the Bay of Remara."), "mayene": ([756, -1848], "Tip of its peninsula."),
    "jurene": ([5.2, -650], "On the Cairhienin bank of the Erinin, above Aringill. A ship that passes a little above it one day reaches Aringill before sunset the next, if the stranded ship that Mat sees is the one we think.", 40), "tear-waygate": ([124.4, -1507.4], "In the old Ogier grove, a few miles outside the eastern wall of Tear.", 5),
    "canluum": ([-130, 615], "In the east of Kandor, near enough to the Blight that its guards are always watchful, and within fifty miles of the border of Arafel.", 40),
    "manala": ([-160, 613], "On the road from Canluum to Chachin.", 40),
    "ravinda": ([-252, 603], "On the road from Canluum, two days' ride short of Chachin. From Manala we count at least four days of hard riding.", 30),
    # Moved because the days that journeys take in the books contradicted the solved spot.
    "market-sheran": ([-321, -733.6], "Nearer Four Kings than Carysford. Rand and Mat get there from Four Kings in a night and a day, on foot and with one ride, and need two more days of rides and walking to reach Carysford.", 20),
    "malkier-borderfort": ([541, 777], "North of the lakes, before the Mountains of Dhoom. The books name Malkier’s Borderforts together and never say where any of them stood.", 60),
    "malkier-borderfort-west": ([484, 768], "North-west of the lakes, before the Mountains of Dhoom. The books name Malkier’s Borderforts together and never say where any of them stood.", 60),
    "malkier-borderfort-east": ([611, 765], "North-east of the lakes, before the Mountains of Dhoom. The books name Malkier’s Borderforts together and never say where any of them stood.", 60),
    "seven-towers": ([566, 712], "By the lakes north-west of Fal Dara. The hill where the party camps, just east of the lakes, is a whole day's ride from the town.", 40),
    "eye-of-the-world": ([580, 780], "North of the Seven Towers, under the Mountains of Dhoom. Riding back from it they pass the lakes soon after noon. It is found by need and not by place, so no spot for it can be sure.", 60),
    "ebou-dar-waygate": ([-1047.6, -1704.9], "East of the river, behind the Rahad. Barashta, the city that the Ogier built, stood mostly on that bank.", 10),
    "maradon-waygate": ([-818.7, 638.9], "South of Maradon, outside the bend of the river.", 10),
    "new-braem-waygate": ([-176.9, -558.2], "Near New Braem, which took its name from the older city.", 20),
    "fal-dara-waygate": ([591.4, 660.4], "A few miles south-west of Fal Dara, whose towers are in sight from the hills near it.", 8),
    "medo": ([497, 600.5], "On the Mora, south-west of Fal Dara. Men on foot march there through hills, in about a week at most by our count from the moon.", 40),
    "tremonsien": ([270, -219], "South of Kinslayer's Dagger, on the way to Cairhien. Two days' ride brings Rand there from the far side of the mountains.", 35),
    "cairhien-waygate": ([253, -299], "On Lord Barthanes's estate, a short evening's ride outside Cairhien. The side of the city is ours.", 10),
    "tear-portal-stones": ([124, -1511], "The stone that Rand uses lies among small round hills south of the old Ogier grove, less than an hour's ride from the edge of the city. Where the others in the country lie isn't told.", 5),
    # Places that only the characters' journeys need.
    "worlds-end-cliff-top": ([-1226, 532], "Somewhere along the sea cliffs of Saldaea. The book doesn't say where on them.", 150),
    "blood-springs": ([377, 525.4], "On the Mora, some way above Merrilor. The army falls back along that river from Tarwin's Gap, so we take its river to be the Mora. The book doesn't say how far down it is.", 80),
    "hawal-ford": ([156.5, 418.55], "On the Mora just below the south end of Polov Heights, a mile or two above the place where it meets the Erinin.", 1),
    "stedding-sholoon": ([161.9, 420.5], "In the woods on the eastern side of the Field of Merrilor, across from the old ruins. How far in among the trees is our guess.", 2),
    "kandor-ford": ([-71.1, 428], "On the border river where the hills of southern Kandor reach it.", 30),
    "algarins-manor": ([540, -1390], "Just inside Tear, about a day's fast ride west of the Spine and a few days from Stedding Shangtai.", 60),
    "kings-crossing": ([-835, -862], "In the north of Altara, a few miles from Andor and a hundred and fifty leagues west of Caemlyn.", 50),
    # Beyond the Waste and the ocean
    "sharan-trade-town-1": ([2197, 650], "The trade towns stand along the Cliffs of Dawn. Their spacing is a guess."), "sharan-trade-town-2": ([2107, 470], "The trade towns stand along the Cliffs of Dawn. Their spacing is a guess."),
    "sharan-trade-town-3": ([2057, 320], "The trade towns stand along the Cliffs of Dawn. Their spacing is a guess."), "sharan-trade-town-4": ([2016, 170], "The trade towns stand along the Cliffs of Dawn. Their spacing is a guess."),
    "sharan-trade-town-5": ([1914, 20], "The trade towns stand along the Cliffs of Dawn. Their spacing is a guess."), "sharan-trade-town-6": ([1795, -130], "The trade towns stand along the Cliffs of Dawn. Their spacing is a guess."),
    "marendalar": ([-12120, -2800], "Matching it to the unnamed island on the guide's map is a guess."), "seanchan-western-island": ([-15430, -1550], "Off the west coast."), "seanchan-southwestern-island": ([-15230, -5840], "Off the south-west coast."),
    "tower-of-ghenjei": ([-925, -505], "On the eastern side of the Arinelle, back from the water."),
    "manetheren-city": ([-1312, -645], "In the Mountains of Mist, at the head of the Manetherendrelle."),
    "manetheren-waygate": ([-1312.42, -645.38], "High on the slope over the city that is gone, with the valley and its river below.", 60),
    "harlon-bridge": ([-279.5, -762], "We put it some 40 miles short of Cullen's Crossing, because Elayne's party needs eight days, with snow and waits at inns, between the two. The Companion's ten miles from Caemlyn fits Cullen's Crossing better.", 30),
    "cullens-crossing": ([-246, -746], "Ten miles from Caemlyn.", 5),
    "ankor-dail": ([735, 525], "On the western side of the Spine."),
    "shon-kifar": ([-12026, -3340], "At the tip of an eastern cape."),
    "takisrom": ([-13558, -885], "On the dividing channel, east of Imfaral."),
    "towers-of-midnight": ([-13742.7, -791], "On open ground south of Imfaral, whose hills lie to the north. The books put the towers at the city and don't say on which side, or how far off.", 213),
    "shara-pass": ([1860, -53], "A way through the Cliffs of Dawn."), "merinloe": ([-10850, -4480], "By the eastern coast of Seanchan."),
    "maram-kashor": ([-11920, -5800], "An island at the very southeastern tip of Seanchan (TGS prologue). Its size and shape are ours.", 200),
}

# ---- Shores ----------------------------------------------------------------------------------
# A stretch of coast drawn by hand, for a city whose own plan shows how its harbour lies. coasts.py puts it in the place of what it
# made between the points nearest to the first and the last of these. Each: the land, the line, its basis and the reason.
SHORES = {
    "ebou-dar-bay": ("westlands", [
        P("ebou-dar", x, y) for x, y in (
            (-8.3, -12.2), (-7.7, -10.7), (-7.2, -9.1), (-6.3, -7.8), (-5.9, -6.6), (-4.9, -5.7), (-4.1, -4.8), (-3.2, -4.3), (-2.5, -3.6), (-1.5, -3.2), (-.8, -2.7),
            (-.1, -2.5), (.5, -2.3), (1.2, -1.75), (1.85, -1.15), (2.3, -.55), (2.65, -.15), (2.9, -.1), (3.2, -.2), (3.45, -.7), (3.6, -1.4), (3.95, -2.1), (4, -3), (4.4, -3.9), (4.5, -4.8), (5, -5.7), (5.3, -7), (5.9, -8.4))],
        "told", "The city stands at the head of its bay, where the Eldar comes out, with its quay along the whole side by the water and the Rahad across the river mouth (TPoD 5; WH 28; city plan in the 1997 guide). Left to itself the head of the bay came to lie three miles off."),
}

# ---- Land -------------------------------------------------------------------------------------
B, F, T, I, E, G = "bandar-eban", "falme", "tanchico", "illian-city", "ebou-dar", "godan"
MAINLAND = [
    [-1130, 1370], [-1240, 1200], [-1262, 1010], [-1215, 860], [-1196, 780], [-1212, 700], [-1228, 610], [-1240, 530], [-1270, 440], [-1300, 350], [-1360, 245],   # Saldaea, World's End
    [-1480, 190], [-1640, 120], P(B, 0, 62), P(B, -8, 12), P(B, -5, 0), P(B, -9, -14), [-1835, -130], [-1790, -280], [-1765, -410],  # Arad Doman, Almoth Plain
    [-1790, -465], [-1870, -482], [-1970, -503], P(F, -12, 24), P(F, -2, 3), P(F, -2, -2), P(F, -12, -22),   # Toman Head
    [-1990, -622], [-1880, -650], [-1780, -668], [-1740, -720], [-1755, -820], [-1805, -910],               # Tarabon
    P(T, -6, 4), P(T, -8, -14), P(T, -3, -12), P(T, -2, -2), P(T, 3, -2), P(T, 6, -10), P(T, 14, -16),       # Tanchico Bay
    [-1835, -1080], [-1775, -1190], [-1725, -1310], [-1695, -1420], [-1700, -1500],                          # Shadow Coast
    [-1745, -1580], [-1800, -1665], [-1835, -1728], [-1805, -1732], [-1715, -1650], [-1620, -1570],          # Windbiter's Finger
    [-1490, -1565], [-1360, -1595], [-1240, -1645], [-1140, -1698], P(E, -28, -15), P(E, -10, -13), P(E, -4, -11), P(E, -3, -5), P(E, -1, -2), P(E, 3, -2), P(E, 5, -6), P(E, 5, -11), P(E, 12, -14), P(E, 24, -16),
    [-990, -1738], [-900, -1712], [-830, -1675], P("arran-head", 0, -12), P("arran-head", 14, 4),            # Altara
    [-772, -1500], [-735, -1405], [-650, -1375], [-585, -1420], [-555, -1540], [-535, -1660], [-500, -1780],  # Kabal Deep
    P(I, -10, 6), P(I, -3, -4), P(I, 10, -10), [-370, -1838], [-260, -1770], [-130, -1705], [0, -1668], [70, -1645],
    [110, -1652], [145, -1668], [190, -1650], [270, -1660], [360, -1692], [460, -1672], P(G, -20, -14), P(G, 4, -3),  # Fingers of the Dragon, Bay of Remara
    [575, -1592], [622, -1578], [668, -1600], [692, -1660], [712, -1740],
    P("mayene", -14, 20), P("mayene", -5, -5), P("mayene", 2, -7), P("mayene", 9, 2), [776, -1770], [798, -1700], [860, -1690],  # Mayene, Drowned Lands
    [960, -1790], [1100, -1830], [1405, -1826], [1731, -1908], [1880, -1810], [1985, -1735], [1960, -1860], [1955, -1985], [2180, -1960],  # Termool, mouth of the Rift
    [2296, -2248], [2376, -2405], [2573, -2943], P("sharan-port-1", -14, -5), P("sharan-port-2", -10, -14), [3330, -3650], P("sharan-port-3", 6, -14), [3303, -3264], [3720, -3170],
    P("sharan-port-4", 2, -14), P("sharan-port-5", -6, -14), P("sharan-port-5", 14, 0), [3823, -2748], [4155, -2241], [4296, -1937], [3902, -1837], [4113, -1184], [3818, -730],
    [3923, -71], [4024, 234], [4480, 397], [3990, 571], [4140, 720], [4170, 1000], [4060, 1230], [3100, 1340], [2000, 1385], [900, 1395], [200, 1430], [-500, 1400],
]
# name: (centre, east-west radius, north-south radius, tilt in degrees, basis)
ISLANDS = {
    "tremalking": (P("tremalking"), 95, 60, 20), "qaim": (P("qaim"), 24, 15, -15), "cindaking": (P("cindaking"), 70, 48, 10),
    "aile-dashar-1": (P("aile-dashar"), 38, 22, 30), "aile-dashar-2": (P("aile-dashar", -62, 44), 24, 15, -10), "aile-dashar-3": (P("aile-dashar", 55, -40), 20, 14, 0),
    "aile-somera-1": (P("aile-somera"), 42, 24, 80), "aile-somera-2": (P("aile-somera", 22, 74), 26, 15, 60), "aile-somera-3": (P("aile-somera", -18, -72), 24, 16, 90),
    "aile-jafar-1": (P("aile-jafar"), 36, 22, 60), "aile-jafar-2": (P("aile-jafar", 34, 52), 20, 13, 20), "aile-jafar-3": (P("aile-jafar", -20, -60), 26, 15, 75),
    "southern-sea-folk-isles-1": (P("southern-sea-folk-isles"), 45, 28, 20), "southern-sea-folk-isles-2": (P("southern-sea-folk-isles", 90, 35), 28, 18, -20), "southern-sea-folk-isles-3": (P("southern-sea-folk-isles", -70, -55), 24, 15, 40),
    "far-aryth-isles-1": (P("far-aryth-isles"), 50, 30, 10), "far-aryth-isles-2": (P("far-aryth-isles", -95, 40), 30, 18, 50), "far-aryth-isles-3": (P("far-aryth-isles", 80, -60), 26, 17, -30),
    "dhoom-isle-1": ([-1290, 838], 24, 12, 0), "dhoom-isle-2": ([-1350, 850], 17, 9, 10), "dhoom-isle-3": ([-1412, 844], 11, 7, -10),
    "finger-rock-1": ([-1852, -1752], 8, 4, 55), "finger-rock-2": ([-1868, -1778], 6, 3, 50), "finger-rock-3": ([-1888, -1802], 4, 2.5, 50),
    "marendalar": (P("marendalar"), 170, 95, 60), "maram-kashor": (P("maram-kashor"), 90, 50, 20), "seanchan-western-island": (P("seanchan-western-island"), 110, 60, 80), "seanchan-southwestern-island": (P("seanchan-southwestern-island"), 120, 70, 10),
    "seanchan-northwest-isles-1": ([-15920, 50], 60, 34, 40), "seanchan-northwest-isles-2": ([-15990, 145], 38, 22, 70),
    "seanchan-northeast-isles-1": ([-12270, 950], 58, 30, -20), "seanchan-northeast-isles-2": ([-12165, 890], 40, 22, 10), "seanchan-northeast-isles-3": ([-12230, 1040], 26, 15, 50),
    "seanchan-channel-islands-1": ([-13965, -2400], 26, 14, 60), "seanchan-channel-islands-2": ([-13931, -2334], 18, 10, 60),
}
# Regions of the research whose outline is itself a coast.
LAND_FROM = ["seanchan-north", "seanchan-south", "land-of-the-madmen"]
# Their lines, redrawn by hand. The rough lie of the land is that of the research: how many gulfs and arms, and where.
# The bends are ours.
REDRAWN = {
    "seanchan-north": [[-15431, 4], [-15308, 550], [-14781, 946], [-13890, 1041], [-13112, 1187], [-12599, 986], [-12800, 560], [-13101, 36], [-13353, -363], [-13560, -911], [-13692, -1453],
                       [-14000, -1860], [-14130, -2339], [-14428, -2828], [-14700, -2560], [-14600, -2050], [-14400, -1650], [-14290, -1100], [-14060, -420], [-13890, -60], [-13760, 330],   # Imfaral's arm
                       [-14040, 60], [-14250, -330], [-14480, -640], [-14620, -1020], [-14690, -1650], [-14850, -2150], [-15060, -2780], [-15385, -3378], [-15500, -3030], [-15248, -2079], [-15190, -1400], [-14984, -772], [-15210, -330]],
    "seanchan-south": [[-12732, 472], [-12400, 250], [-12130, 420], [-11832, 323], [-12010, 60], [-12270, -330], [-11960, -330], [-12080, -640], [-12430, -930], [-12383, -1221], [-12334, -1570], [-12635, -2216],
                       [-13087, -2957], [-12988, -3305], [-12500, -3200], [-12042, -3243], [-11992, -3498], [-12494, -4015], [-12395, -4371], [-12200, -4080], [-11849, -3791], [-11154, -4313], [-10656, -4474], [-11000, -4950], [-11350, -5330], [-11780, -5620], [-12150, -5780], [-12420, -5560], [-12740, -5350], [-13080, -5180], [-13060, -5480], [-12960, -5880], [-12760, -6300], [-12680, -6660], [-13000, -6430], [-13400, -6120], [-13760, -5850], [-13990, -5620], [-14267, -5582], [-14220, -5950], [-14080, -6280], [-13980, -6560], [-14350, -6230], [-14700, -5900], [-15100, -5620], [-15550, -5330], [-15950, -5090], [-16280, -4860],
                       [-16569, -4577], [-16319, -4224], [-15970, -4122], [-15870, -4440], [-15400, -4520], [-14960, -4400], [-14822, -3962], [-15000, -4040], [-15330, -4150], [-15600, -3980],
                       [-15775, -3800], [-15826, -3620], [-15400, -3560], [-14950, -3330], [-14500, -3060], [-13989, -2798], [-13741, -1996], [-13439, -1346], [-13188, -696]],
    "land-of-the-madmen": [[-1696, -4998], [-1480, -4860], [-1330, -4700], [-1096, -4648], [-900, -4740], [-640, -4560], [-296, -4448], [-60, -4600], [90, -4800], [260, -4720], [404, -4640], [650, -4780], [903, -4848],
                           [1000, -5050], [1180, -5120], [1303, -5348], [1190, -5520], [960, -5600], [1010, -5780], [1103, -5898], [880, -6010], [502, -6048], [330, -6240], [60, -6300], [-248, -6448], [-480, -6330],
                           [-620, -6110], [-898, -5999], [-1090, -6050], [-1350, -5860], [-1548, -5699], [-1420, -5480], [-1600, -5300]],
}
# id: (pole, edge from west to east). Both ends of an edge meet at the seam, so they lie equally far south.
# The guide puts the southern ice within 500 miles of the Land of the Madmen. Elsewhere it lies further back. Its bays and
# tongues are ours: the guide's map shows only that the edge waves, and that wide open sea parts it from Seanchan.
ICE = {
    "northern-ice-cap": (2435, [[-16950, 1500], [4950, 1500]]),
    "southern-ice-cap": (-8520, [[-16950, -7160], [-16200, -7260], [-15400, -7190], [-14700, -7430], [-13900, -7400], [-13100, -7480], [-12300, -7390], [-11500, -7360], [-10600, -7150], [-9700, -7230],
                                 [-8800, -7080], [-7900, -7190], [-7000, -7120], [-6000, -7260], [-5000, -7130], [-4100, -7200], [-3200, -7050], [-2400, -7090], [-1500, -6960], [-700, -6930], [-100, -6915],
                                 [500, -6960], [1300, -7050], [2100, -6990], [2900, -7140], [3800, -7060], [4500, -7200], [4950, -7160]]),
}

# What kind of coast a stretch is. tools/solve/coasts.py draws the line, and lists the kinds. Where nothing is said here,
# ranges near the sea give drowned valleys, or fjords in the far north and south, and lower country gives bays and beaches.
# name: (kind, line, miles on either side, basis, why)
COASTS = {
    "worlds-end": ("wall", [[-1130, 1370], [-1240, 1200], [-1262, 1010], [-1215, 860], [-1196, 780], [-1240, 530], [-1300, 350], [-1350, 255]], 45, "book",
                   "Unbroken cliffs for hundreds of miles above reefs, with no harbour, running on into the Blight (Companion; TGS 22)."),
    "toman-head": ("cliffs", [[-1790, -465], [-1970, -503], P(F), [-1990, -622], [-1780, -668]], 30, "book", "Dark cliffs broken by narrow strips of sand (TGH 29)."),
    "shadow-coast": ("broken", [[-1740, -1290], [-1695, -1420], [-1700, -1500], [-1745, -1580], [-1620, -1570], [-1490, -1565], [-1400, -1590]], 45, "book",
                     "A broken, reef-strewn shore with many small islands and few harbours (LoC 20; Companion)."),
    "windbiters-finger": ("broken", [[-1745, -1610], [-1820, -1715], [-1870, -1790]], 40, "book", "A jagged, partly drowned peninsula that breaks up into rocks and islets (Companion)."),
    "kabal-deep-east": ("rias", [[-585, -1420], [-555, -1540], [-535, -1660], [-510, -1750]], 30, "inferred", "Mountains wall this shore, and the sea is bottomless a mile out."),
    "illian-marsh": ("marsh", [P(I, -20, 10), P(I), [-370, -1838], [-260, -1770]], 35, "inferred", "Miles of marsh surround the city of Illian (TDR 41)."),
    "maredo-shore": ("sands", [[-210, -1745], [-130, -1705], [0, -1668]], 35, "guess", "Open grassland runs to the sea here."),
    "fingers-of-dragon": ("marsh", [[70, -1645], [110, -1652], [145, -1668], [190, -1650]], 30, "book", "A delta of twisting channels and swamp."),
    "tear-shore": ("sands", [[270, -1660], [360, -1692], [460, -1672]], 35, "guess", "The flat country of Tear runs down to the sea."),
    "drowned-lands": ("marsh", [[640, -1590], [692, -1660], [712, -1740], [798, -1700], [860, -1690]], 45, "inferred", "The Drowned Lands are swamp down to the sea."),
    "termool": ("sands", [[960, -1790], [1100, -1830], [1405, -1826], [1731, -1908]], 70, "inferred", "The dunes of the Termool run down to the coast."),
    "almoth-shore": ("mixed", [[-1835, -130], [-1790, -280], [-1765, -410]], 50, "guess", "Low, open country."),
    "seanchan-north-west": ("isles", [[-15700, 250], [-15600, -50], [-15250, 700]], 260, "inferred", "The guide's map strews the corner with islands. Ours are not the same ones."),
    "seanchan-north-east": ("isles", [[-12900, 1000], [-12700, 900], [-12550, 600]], 260, "inferred", "The guide's map strews the corner with islands. Ours are not the same ones."),
    "sea-folk-isles": ("isles", "land:aile-", 70, "guess", "Scattered groups of islands. The books don't count them."),
    "southern-isles": ("isles", "land:southern-sea-folk-isles", 70, "guess", "Scattered groups of islands. The books don't count them."),
    "far-aryth-isles": ("isles", "land:far-aryth-isles", 70, "guess", "Scattered groups of islands. The books don't count them."),
    "tremalking": ("rias", "land:tremalking", 110, "inferred", "The largest of the islands, and mountainous (TPoD 1)."),
    "cindaking": ("rias", "land:cindaking", 90, "guess", "Nothing is told of its shore."),
    "madmen": ("fjords", [[-1650, -5100], [0, -4600], [1500, -5400], [0, -6500], [-1650, -5100]], 500, "guess", "Torn by the Breaking and by volcanoes, and never mended."),
}

# ---- Mountains and hills: x, y, peak feet, half width in miles ----------------------------------
RANGES = {
    "spine-of-the-world": [[719, 800, 11000, 26], [738, 745, 14000, 34], [795, 640, 18000, 62], [795, 450, 21000, 80], [752, 100, 23000, 85], [738, -140, 25000, 85], [715, -600, 24000, 85],
                           [655, -900, 21000, 78], [630, -1100, 17000, 60], [600, -1250, 11000, 48], [592, -1350, 6000, 30]],
    "mountains-of-mist": [[-1279, 63, 6000, 35], [-1290, -60, 12000, 48], [-1302, -347, 15000, 58], [-1325, -560, 16000, 60], [-1313, -650, 16000, 60], [-1325, -740, 15000, 60], [-1310, -900, 13000, 48], [-1300, -1075, 7000, 35]],
    "mountains-of-dhoom": [[-1202, 830, 8000, 35], [-1000, 838, 13000, 50], [-795, 832, 15000, 55], [-303, 830, 15000, 55], [104, 835, 16000, 55], [470, 868, 15000, 45], [640, 862, 13000, 38], [760, 822, 14000, 40],
                           [1096, 800, 14000, 55], [2200, 775, 14000, 60], [3015, 755, 14000, 60], [4090, 735, 10000, 45]],
    # The west wall of Tarwin's Gap. The Spine's end is the east one.
    "dhoom-tarwin-wall": [[626, 850, 12000, 30], [650, 812, 12000, 26], [663, 770, 11000, 24], [660, 738, 7000, 18]],
    "banikhan-mountains": [[-1140, 740, 5000, 25], [-1175, 550, 8000, 34], [-1245, 360, 5000, 25]],
    "kinslayers-dagger": [[722, -25, 14000, 45], [600, -62, 13000, 42], [430, -78, 12000, 38], [300, -110, 6000, 28]],
    "black-hills": [[-521, 354, 1800, 70], [-373, 114, 2600, 85], [-245, -60, 2000, 60]],
    "damona-mountains": [[-775, -1110, 4000, 22], [-758, -1225, 8000, 36], [-745, -1310, 8500, 34], [-735, -1365, 5000, 22]],
    "venir-mountains": [[-965, -1662, 4500, 16], [-840, -1622, 4500, 16]],
    "nemarellin-mountains": [[-522, -1470, 4500, 15], [-503, -1640, 4500, 14]],
    "doirlon-hills": [[-372, -1470, 1200, 20], [-365, -1620, 1000, 20]],
    "cumbar-hills": [[-615, -1115, 800, 12], [-540, -1128, 800, 14]],
    "cordese-hills": [[-1078, -1690, 700, 4], [-1096, -1674, 800, 4]],
    "chishen-mountains": [[-60, -830, 3500, 14], [-22, -880, 5000, 18], [15, -945, 3500, 14]],
    "hills-of-absher": [[-1091, -520, 1200, 35], [-968, -590, 1500, 40], [-853, -660, 1000, 35]],
    "sand-hills": [[-1268, -530, 900, 8], [-1271, -612, 900, 8]],
    # Forested, just north of Far Madding, and rising on their north side to a line of mountains from north-east to south-west (WH 23).
    "hills-of-kintara": [[-62, -1082, 1600, 18], [-142, -1130, 3200, 20], [-228, -1180, 1600, 18]],
    "rhannon-hills": [[-1022, -1703, 600, 2.5], [-1010, -1701, 700, 3]],
    "toman-head-north-mountains": [[-1850, -508, 3000, 10], [-1955, -528, 3500, 10], [-2046, -537, 1500, 6]],
    "arafel-western-mountains": [[-80, 670, 6000, 22], [-78, 583, 8000, 25], [-80, 510, 5000, 18]],
    "kandor-mountains": [[-450, 650, 5000, 25], [-385, 560, 8000, 28], [-350, 480, 5500, 25]],
    "shadow-coast-hills": [[-1620, -1395, 3500, 25], [-1515, -1420, 4500, 28], [-1420, -1425, 3000, 20]],
    "waste-spur-range-north": [[822, -252, 7000, 16], [870, -232, 6000, 16], [935, -215, 4000, 12]],
    "waste-spur-range-middle": [[795, -710, 8000, 24], [965, -640, 7000, 24], [1300, -485, 4500, 18]],
    "waste-spur-range-south": [[730, -920, 8000, 24], [925, -810, 7000, 24], [1160, -685, 4500, 18]],
    "mountains-of-dhoom-seanchan": [P("nodes:mountains-of-dhoom-seanchan", 12000, 55)],
    "sharan-western-mountains": [P("nodes:sharan-western-mountains", 21000, 90)],
    "sharan-eastern-mountains": [P("nodes:sharan-eastern-mountains", 12000, 55)],
    "imfaral-peaks": [P("nodes:imfaral-peaks", 12000, 55)],
    "seanchan-seandar-highlands": [P("nodes:seanchan-seandar-highlands", 10000, 60)],
    "seanchan-sohima-range": [P("nodes:seanchan-sohima-range", 12000, 55)],
    "seanchan-great-range": [P("nodes:seanchan-great-range", 20000, 95)],
    "seanchan-equator-range": [P("nodes:seanchan-equator-range", 13000, 60)],
    "seanchan-eastern-range": [P("nodes:seanchan-eastern-range", 14000, 70)],
    "seanchan-southern-range": [P("nodes:seanchan-southern-range", 12000, 60)],
    "seanchan-western-range": [P("nodes:seanchan-western-range", 14000, 70)],
}
RANGE_NOTES = {  # ranges the research doesn't name
    "dhoom-tarwin-wall": "A spur of Dhoom, so that the Gap is a long corridor between heights, as the books say. Its line is ours.",
    "arafel-western-mountains": "Arafel is said to be mountainous toward Kandor at the Firchon Pass. The course is a guess.",
    "kandor-mountains": "Kandor is hill and mountain country in the middle and north. The course is a guess.",
    "shadow-coast-hills": "Tall dark hills and mountains stand inland of the Shadow Coast. The course is a guess.",
}
# How many side ranges a chain of mountains sends out on the left and on the right of its path, 0 to 1. Below 0.6 they are
# short. The books tell of few, so nearly every arm is our invention; where they do say something, it is kept here.
SPURS = 0.85
SPURS_OF = {
    "spine-of-the-world": (0.4, 0.9),     # told: three small ranges branch off into the Waste. They are drawn on their own, so ours on that side are few and short
    "waste-spur-range-north": 0.5, "waste-spur-range-middle": 0.5, "waste-spur-range-south": 0.5,  # told: small
    "mountains-of-dhoom": (0.85, 0.5),    # told: seen from the south it stands like a wall across the whole horizon, with foothills before it
    "dhoom-tarwin-wall": 0,               # it is an arm itself
    "nemarellin-mountains": (0.5, 0.3),   # told: a wall along the Deep, with low folded hills to the east
    "banikhan-mountains": (0.9, 0.3),     # told: a wall towards the sea, with foothills on the landward side
    "toman-head-north-mountains": 0.4, "chishen-mountains": 0.5,  # told: low or narrow
}
# Where no side range may stand, with its reach in miles.
BARE = {
    "mountains-of-mist": [([-1235, -985], 75)],  # told: towards Ghealdan they give way abruptly to low, forested foothills
}
PEAKS = {  # feet, radius in miles
    "dragonmount": (30000, 9), "shayol-ghul": (9000, 4), "chaendaer": (6000, 7), "blinders-peak": (3500, 7), "favlend-mountain": (3500, 7), "mount-sardlen": (3500, 7),
}
VOLCANOES = [[-700, -5050, 9000, 22], [150, -5000, 11000, 25], [800, -5350, 10000, 24], [-250, -5650, 13000, 28], [500, -5950, 9000, 22], [-650, -5900, 8000, 20]]
PASSES = {  # feet, radius
    "jangai-pass": (9000, 14), "niamh-passes": (12000, 9), "tarwins-gap": (2500, 8), "firchon-pass": (3500, 8), "malvide-narrows": (2500, 6), "molvaine-gap": (2500, 6),
}
# Passes that run on for longer than their range is wide, as a line from end to end.
PASS_PATHS = {"tarwins-gap": [[690, 722], [689, 772], [694, 810], [703, 848], [710, 900]]}

# ---- Water: x, y, width in miles ---------------------------------------------------------------
# The Erinin splits round the island of Tar Valon. banks.json says which bank a town belongs on.
RIVERS = {
    "river-erinin": (None, [P("niamh-passes", -20, -12, .02), [560, 395, .08], [350, 372, .12], P("field-of-merrilor", 9, -7, .16), P("field-of-merrilor", .75, -2.8, .18), P("field-of-merrilor", -.75, -1.85, .18), P("field-of-merrilor", -1.95, -1.35, .19),
                            P("field-of-merrilor", -2.95, -.5, .2), P("field-of-merrilor", -4.6, -.4, .22), [30, 408, .25], [-69.7, 385, .3], [-78, 235, .4], [-28, 60, .55], [.3, 7, 1.7],
                            [1.5, 3.1, .6], [2.1, .4, .6], [2.2, -1.9, .6], [.7, -6.2, 1.8], [36, -60, .8], [52, -130, .75], [-29.5, -295, .8], [-18.8, -480, .85], [-8, -600, .85], P("jurene", -.8, 0, .88), [27.2, -743, .9], [58, -900, 1.1], [98, -1130, 1.2],
                            [118, -1330, 1.3], P("tear-city", -1.2, 0, 1.4), [127, -1560, 1.4], [128, -1662, 1.2]]),
    "river-erinin-west-channel": ("river-erinin", [[.3, 7, 1], [-1.7, 2.6, .6], [-2.1, 0, .6], [-1.7, -2.7, .6], [.7, -6.2, 1]]),
    "fingers-of-dragon-west": (None, [[127, -1560, .6], [114, -1570, .57], [102, -1600, .5], [82, -1647, .5]]),
    "fingers-of-dragon-east": (None, [[127, -1560, .6], [165, -1600, .5], [185, -1652, .5]]),
    "river-mora": ("river-erinin", [[570, 672, .04], P("medo", -.6, 0, .12), [424.1, 550.8, .13], [330, 500, .14], P("field-of-merrilor", 10.5, 9.5, .14), P("field-of-merrilor", 4.6, 5.5, .14), P("field-of-merrilor", 1.65, 3.65, .14), P("field-of-merrilor", .75, 2.95, .14),
                                  P("field-of-merrilor", -.2, 2.1, .14), P("field-of-merrilor", -.95, 1.4, .14), P("hawal-ford", 0, 0, .14), P("field-of-merrilor", -2.45, .35, .14), P("field-of-merrilor", -2.95, -.5, .14)]),
    "kandor-arafel-border-river": ("river-erinin", [[-76, 505, .02], [-72, 455, .04], [-69.7, 385, .06]]),
    "river-luan": ("river-erinin", [[-282, 235, .03], [-176, 0, .08], [-29.5, -295, .15]]),
    "river-alguenya": ("river-erinin", [[250, -30, .03], [236, -180, .1], [241, -262, .2], P("cairhien-city", -1.02, 1.3, .3), P("cairhien-city", -1.02, 0, .3), P("cairhien-city", -1.02, -1.3, .3), [155, -510, .4], [27.2, -743, .5]]),
    "river-gaelin": ("river-alguenya", [[718, -96, .03], [683, -124, .05], [600, -150, .08], [465, -205, .1], [330, -250, .12], [241, -262, .15]]),
    "river-iralell": ("river-erinin", [[600, -1055, .03], [450, -1085, .1], [250, -1105, .15], [98, -1130, .2]]),
    "river-manetherendrelle": (None, [[-1322, -655, .02], [-1230, -682, .05], [-1140, -682, .06], [-1076, -642, .1], [-1000, -735, .15], [-895, -835, .2], [-748, -895, .3], [-715, -990, .5], P("remen", 1, 1, .6),
                                      [-676, -1180, .7], [-590, -1300, .8], [-478, -1450, 1], [-450, -1640, 1.1], P("illian-city", -1.5, 0, 1.2), P("illian-city", -3, -10, 1.2)]),
    "river-arinelle": ("river-manetherendrelle", [[-722, 770, .02], [-763, 665, .08], P("maradon", 4, 3, .12), P("maradon", .2, 1.5, .12), P("maradon", -.75, .6, .12), P("maradon", -.75, -.6, .12), P("maradon", -4, -4, .12), [-838, 350, .2], [-927, 160, .22], [-1058, 0, .25], [-1091, -300, .28], P("shadar-logoth", 1.9, 0, .3),
                                                  P("river-kings", -3, 1.4, .3), P("river-kings", -.4, .1, .16), P("river-kings", .4, -.1, .16), P("river-kings", 3, -1.8, .3), [-940, -521, .35], [-865, -540, .38], P("whitebridge", -.4, 0, .45), [-748, -895, .5]]),
    "river-taren": ("river-manetherendrelle", [[-1335, -540, .03], P("taren-ferry", 0, .5, .1), [-1154, -548, .1], [-1090, -612, .11], [-1076, -642, .12]]),
    "river-haevin": ("river-arinelle", [[-285, -185, .02], [-541, -130, .05], [-779, -300, .08], [-865, -540, .1]]),
    "winespring-water": ("river-taren", [P("emonds-field", .32, -.02, .006), [-1200, -606, .01], [-1150, -616, .02], [-1090, -612, .02]]),
    "river-cary": ("river-manetherendrelle", [[-262, -690, .01], P("carysford", 0, 0, .0155), [-303, -830, .05], [-361, -1060, .1], [-420, -1270, .12], [-478, -1450, .14]]),
    "river-storn": ("river-reisendrelle", [[-497, -963, .02], [-545, -1000, .06], P("lugard", 1, .5, .08)]),
    "river-reisendrelle": ("river-manetherendrelle", [[-505, -1085, .02], [-550, -1072, .05], P("lugard", 1, .5, .07), [-620, -1090, .1], [-676, -1180, .12]]),
    "river-boern": ("river-eldar", [[-1285, -930, .02], P("jehannah", 0, .5, .06), [-1112, -955, .07], [-1105, -985, .08], [-1068, -1070, .1], [-1000, -1165, .11], [-980, -1215, .12], P("boannda", .6, .4, .12), P("boannda", 0, -.7, .12)]),
    "river-eldar": (None, [[-1285, -1115, .02], [-1160, -1190, .08], P("samara", 0, -.6, .15), P("boannda", -.7, .3, .2), P("boannda", 0, -.7, .2), [-996, -1285, .25], P("salidar", -1, 0, .3), P("so-eban", -.8, 0, .35),
                          P("mosra", -.8, 0, .35), P("cormaed", -.8, 0, .4), P("alkindar", 1.6, .5, .4), [-1062, -1590, .5], [-1042, -1660, .6], P("ebou-dar", 2.6, 1.6, .7), P("ebou-dar", 2.9, -2.6, .8)]),
    "river-dhagon": (None, [[-1295, -75, .02], [-1500, -10, .08], [-1700, 25, .15], P("bandar-eban", 2, 0, .2), P("bandar-eban", -7, -1, .25)]),
    "river-akuum": ("river-dhagon", [[-1330, -325, .02], P("katar", .6, 0, .05), [-1435, -140, .06], [-1500, -10, .08]]),
    "river-andahar": (None, [[-1325, -815, .02], [-1500, -885, .08], [-1700, -970, .15], P("tanchico", 1.5, 0, .25), P("tanchico", 1, -4, .3)]),
    "river-sharia": ("river-eldar", [[-1360, -1225, .02], [-1330, -1330, .05], [-1220, -1345, .08], [-1120, -1395, .12], P("cormaed", -.8, 0, .15)]),
    "river-gaean": ("river-sharia", [[-1262, -1235, .01], P("bellon", .3, 0, .02), [-1220, -1345, .03]]),
    "river-shal": ("river-manetherendrelle", [[-232, -1196, .015], [-300, -1290, .02], [-372, -1400, .03], [-425, -1500, .05], [-430, -1590, .06], [-450, -1640, .08]]),
    "seandar-river": (None, [[-12818, -350, .05], [-12820, -850, .2], P("seandar", 1, 0, .4), [-13220, -1610, .5], [-13310, -1460, .6], [-13525, -1412, .7]]),
    "shon-kifar-river": (None, [[-13970, -3900, .05], [-13470, -4050, .2], [-12920, -3850, .4], [-12300, -3450, .5], P("shon-kifar", -2, -2, .6), P("shon-kifar", 5, -5, .7)]),
    "kirendad-river": (None, [[-14050, -3750, .05], [-13990, -3450, .2], P("kirendad", 1, 0, .4), [-14028, -2772, .5]]),
}
LAKES = {"lake-somal": (P("katar", -18, 12), 9, 6, 30), "seanchan-central-lake": (P("seanchan-central-lake"), 150, 80, 20), "seanchan-western-lake": (P("seanchan-western-lake"), 110, 70, 70)}
THOUSAND_LAKES = (P("seven-towers", -18, 32), 42, 16)     # centre, spread, how many
# The small ones among the Seven Towers, where the city was: feet east and north of its middle, half their length and width, and their tilt.
# The towers' own ground, in settlements/malkier.ts, lies between them. All of it is ours: the books say only that the lakes run through the city.
CITY_LAKES = [(500, 900, 1470, 780, 20), (-1900, 800, 900, 560, -30), (-900, 2450, 900, 500, 35), (1600, 2680, 590, 780, 0), (2560, 950, 670, 500, 10), (2750, -1250, 900, 560, 40), (150, -1750, 920, 530, -15), (-250, -3150, 780, 480, 30), (-3350, -950, 870, 520, -50), (-3900, 2500, 780, 500, 60),
              (-1000, 4800, 900, 500, 10), (1900, 4400, 870, 480, -25), (4350, 1900, 670, 500, 50), (3700, -2900, 900, 560, -35), (-1750, -3900, 730, 480, 0), (-3500, -2950, 760, 530, 25), (5500, -700, 670, 500, 75), (-5350, 300, 760, 530, 80)]
# Strings of them that lead out from the city to the great lakes: each from, over and to, in miles from its middle, and how many.
LAKE_STRINGS = [([(1, .2), (3.5, 2.5), (6, 12)], 9), ([(.3, 1), (-1, 5), (3, 10)], 7), ([(-.6, .8), (-5, 2), (-13, 6)], 10), ([(-.8, -.3), (-4, -5), (-10, -4)], 9), ([(.3, -.8), (2, -5), (8, -7)], 8), ([(.9, -.3), (6, -2), (11, 2)], 9)]
UNKNOWN_RIVERS = ["river-antaeo"]

# ---- Cliffs: low side on the right of travel -----------------------------------------------------
CLIFFS = {
    "worlds-end": (600, [[-1192, 790], [-1234, 530], [-1294, 352], [-1354, 249]]),
    "garens-wall": (700, [[-1125, -850], [-1060, -885], [-1000, -935], [-985, -985]]),
    "cliffs-of-dawn": (400, [[1748, -178], P("sharan-trade-town-6", -10, 0), P("sharan-trade-town-5", -10, 0), P("sharan-trade-town-4", -10, 0),
                             P("sharan-trade-town-3", -10, 0), P("sharan-trade-town-2", -10, 0), P("sharan-trade-town-1", -10, 0), [2232, 735]]),
    "emerald-cliffs": (500, [[-12345, -1582], [-12378, -1301]]),
}
CLIFF_FLIP = {"cliffs-of-dawn"}  # drawn south to north for reading, reversed on output so the Waste is the low side
RIFT = ([[1745, -200], [1879, -636], [2066, -1407], [2145, -1720], [2185, -1945]], 38, 10000)       # middle line, half width, depth in feet

# ---- Roads ------------------------------------------------------------------------------------
ROADS = {  # through: extra bends only. Everything else follows the research path.
    "gold-road": ["illian-city", [-405, -1500], [-300, -1330], "far-madding"],
    "far-madding-caemlyn-road": ["far-madding", [-150, -1118], [-172, -960], "caemlyn"],
    "far-madding-tear-road": ["far-madding", [-70, -1265], [40, -1410], "tear-city"],
    "illian-tear-road": ["illian-city", [-380, -1780], [-230, -1700], [0, -1590], "tear-city"],
    "maerone-tear-road": ["maerone", [75, -900], [113, -1125], [135, -1330], "tear-city"],
    "kremer-road": ["maradon", [-900, 585], [-1010, 545], "kayacun"],
    "causeway-of-northern-star": ["illian-city", P("illian-city", 1, 10)],
    "maredo-causeway": ["illian-city", P("illian-city", 1.8, 1)],
    "quarry-road": ["emonds-field", P("emonds-field", -20, -3), [-1262, -585]],
    "silver-road": ["lugard", [-560, -1200], [-440, -1420], [-425, -1650], "illian-city"],
    "silk-path": ["jangai-pass", "taien", [940, -165], [1165, -250], [1705, -100], "shara-pass"],
}

# ---- Countries and other named areas --------------------------------------------------------------
REGIONS = {
    "arad-doman": [[-1850, 35], [-1640, 130], [-1480, 200], [-1350, 235], [-1275, 170], [-1280, 60], [-1300, -150], [-1335, -270], [-1400, -330], [-1600, -315], [-1810, -300]],
    "almoth-plain": [[-1810, -300], [-1600, -320], [-1385, -345], [-1370, -440], [-1405, -560], [-1480, -690], [-1700, -690], [-1740, -560], [-1765, -440]],
    "toman-head": [[-1760, -440], [-2080, -480], [-2090, -620], [-1740, -690]],
    "tarabon": [[-1760, -700], [-1480, -695], [-1400, -720], [-1375, -850], [-1385, -1010], [-1385, -1140], [-1375, -1255], [-1440, -1335], [-1560, -1335], [-1730, -1345], [-1800, -1190], [-1900, -1040], [-1900, -970], [-1810, -890]],
    "amadicia": [[-1381, -1140], [-1380, -1080], [-1290, -1115], [-1160, -1195], [-1028, -1208], [-988, -1257.5], [-1000, -1290], [-1044, -1328], [-1046, -1370], [-1058, -1420], [-1100, -1455], [-1300, -1500], [-1440, -1470], [-1436, -1335], [-1371, -1255]],
    "ghealdan": [[-1295, -790], [-1150, -800], [-1040, -790], [-960, -870], [-925, -1000], [-972, -1120], [-981, -1257], [-986.5, -1257], [-1028, -1207], [-1160, -1190], [-1290, -1112], [-1315, -950]],
    "altara": [[-925, -1000], [-878, -817], [-800, -842], [-800, -1008], [-725, -1005], [-690, -1085], [-677, -1180], [-640, -1265], [-690, -1370], [-770, -1430], [-770, -1650], [-900, -1705], [-1040, -1740], [-1130, -1700], [-1210, -1655], [-1180, -1540],
               [-1100, -1457], [-1059, -1421], [-1046, -1368], [-1043, -1327], [-998, -1290], [-986, -1258], [-980, -1256], [-972, -1120]],
    "murandy": [[-720, -990], [-748, -900], [-600, -880], [-360, -880], [-330, -980], [-400, -1150], [-560, -1290], [-590, -1298], [-635, -1265], [-677, -1178], [-690, -1085]],
    "illian": [[-640, -1270], [-590, -1300], [-560, -1292], [-400, -1155], [-340, -1250], [-335, -1810], [-440, -1855], [-515, -1780], [-565, -1600], [-590, -1425], [-690, -1380]],
    "plains-of-maredo": [[-325, -990], [-150, -1000], [40, -985], [90, -1130], [115, -1330], [112, -1500], [70, -1640], [0, -1665], [-150, -1705], [-330, -1800], [-335, -1250], [-395, -1150]],
    "haddon-mirk": [[135, -1140], [300, -1118], [450, -1105], [535, -1180], [530, -1330], [420, -1400], [250, -1410], [165, -1370]],
    "tear": [[135, -1370], [250, -1420], [420, -1410], [535, -1340], [600, -1400], [620, -1570], [560, -1645], [350, -1690], [180, -1660], [70, -1640], [118, -1500]],
    "drowned-lands": [[640, -1500], [800, -1470], [890, -1590], [860, -1690], [798, -1700], [770, -1750], [712, -1740], [680, -1600]],
    "fingers-of-dragon": [[112, -1550], [145, -1550], [205, -1640], [140, -1672], [62, -1645]],
    "shadow-coast": [[-1710, -1348], [-1560, -1338], [-1442, -1338], [-1440, -1475], [-1300, -1505], [-1330, -1595], [-1500, -1565], [-1700, -1500]],
    "windbiters-finger": [[-1690, -1470], [-1590, -1565], [-1710, -1650], [-1800, -1740], [-1840, -1735], [-1760, -1600]],
    "shienar": [[163, 424], [333, 510], [428, 554], [555, 642], [594, 689], [735, 725], [740, 560], [728, 450], [630, 401], [350, 372]],
    "cairhien": [[-29, -209], [232, -60], [300, -110], [430, -80], [600, -65], [690, -50], [712, -140], [700, -330], [640, -600], [480, -700], [28, -742], [-8, -600], [-22, -480], [-30, -310]],
    "hardan": [[60, 230], [350, 335], [520, 240], [560, 40], [430, -30], [300, -60], [180, -20], [50, 60]],
    "malkier": [[450, 688], [594, 689], [675, 710], [690, 780], [560, 830], [450, 810]],
    "plain-of-lances": [[-600, 680], [-510, 680], [-420, 670], [-420, 470], [-580, 460]],
    "proska-flats": [[-1000, 738], [-800, 700], [-790, 645], [-990, 635]],
    "braem-wood": [[-160, -475], [-70, -480], [-55, -560], [-110, -600], [-160, -550]],
    "forest-of-shadows": [[-1270, -735], [-1140, -705], [-1050, -715], [-985, -775], [-900, -850], [-960, -880], [-1200, -810]],
    "paerish-swar": [[-1425, -345], [-1372, -385], [-1385, -520], [-1450, -500], [-1470, -400]],
    "dhallin-forest": [[-1100, -880], [-1010, -900], [-985, -960], [-1040, -965], [-1100, -940]],
    "waterwood": [[-1212, -588], [-1162, -588], [-1158, -628], [-1208, -628]],
    "westwood": [[-1252, -578], [-1231, -582], [-1225, -592], [-1223, -601], [-1225, -612], [-1231, -622], [-1250, -622]],
    "mire": [[-1142, -592], [-1105, -600], [-1100, -626], [-1140, -632]],
    "blasted-lands": [[-100, 970], [560, 930], [720, 1010], [680, 1230], [380, 1300], [-100, 1250]],
    "kabal-deep": [[-755, -1655], [-770, -1500], [-733, -1408], [-650, -1378], [-588, -1423], [-558, -1540], [-538, -1660], [-520, -1760]],
    "bay-of-remara": [[560, -1640], [580, -1595], [622, -1582], [666, -1604], [690, -1660], [712, -1745], [730, -1840], [600, -1800]],
    "tanchico-bay": [P("tanchico", -8, -14), P("tanchico", -2, -3), P("tanchico", 4, -4), P("tanchico", 13, -17), P("tanchico", 2, -24)],
    "sea-of-storms": [[-1700, -1900], [-1100, -1790], [0, -1780], [800, -1950], [1700, -2000], [2200, -2500], [2700, -3900], [2000, -4300], [-1000, -4300], [-2300, -3000]],
    "aryth-ocean": [[-1950, 300], [-1950, -300], [-2150, -600], [-1950, -1300], [-2000, -1900], [-2500, -4300], [-10500, -4300], [-11600, -2500], [-11700, 300], [-10500, 1300], [-4200, 1300], [-4200, 760]],
    "morenal-ocean": [[4400, 0], [4350, -2000], [4300, -3300], [3500, -4500], [4900, -5500], [4900, 0]],
}
CAPITAL = {  # a nation's name stands near the city it is ruled from, not in the middle of its claims
    "altara": "ebou-dar", "amadicia": "amador", "andor": "caemlyn", "arad-doman": "bandar-eban", "arafel": "shol-arbela", "cairhien": "cairhien-city",
    "ghealdan": "jehannah", "illian": "illian-city", "kandor": "chachin", "murandy": "lugard",
    "saldaea": "maradon", "shienar": "fal-moran", "tarabon": "tanchico", "tear": "tear-city",
}
NAME_AT = {"altara": [-1065.1, -1576.9], "tear": [240, -1540]}  # set by hand, clear of the long name of the Fingers of the Dragon beside the city; near Ebou Dar, whose queen is obeyed little beyond it
LABEL_ONLY = {"islands-of-the-dead": [-6000, -1500], "westlands": [-450, -400], "seanchan": [-13500, -3300], "sea-folk-islands": [-2300, -900]}
# Not on the map: later than the start of the series, or a name nobody can place.
LEFT_OUT = {
    "tsodrelle-aman": "Fills after the series begins.",
    "aldael-mountains": "Seanchan name with no known position.",
    "alqam": "Seanchan name with no known position.",
    "ancarid": "Seanchan name with no known position.",
    "barsabba": "Seanchan name with no known position.",
    "dalenshar": "Seanchan name with no known position.",
    "fields-of-peace": "Seanchan name with no known position.",
    "halamak": "Seanchan name with no known position.",
    "ijaz-mountains": "Seanchan name with no known position.",
    "jeranem": "Seanchan name with no known position.",
    "kaensada-hills": "Seanchan name with no known position.",
    "khoweal": "Seanchan name with no known position.",
    "mechoacan": "Seanchan name with no known position.",
    "nkon": "Seanchan name with no known position.",
    "pujili": "Seanchan name with no known position.",
    "salas-plains": "Seanchan name with no known position.",
    "sea-of-lheye": "Seanchan name with no known position.",
    "semalaren": "Seanchan name with no known position.",
    "sen-tjore": "Seanchan name with no known position.",
    "serengada-dai": "Seanchan name with no known position.",
    "tuel": "Seanchan name with no known position.",
    "salaking": "Seanchan name with no known position.",
    "abunai": "Seanchan name with no known position.",
    "sleeping-bay": "On the dividing channel by Takisrom, too small to draw yet.",
}

# ---- What covers the ground. Later entries win. ----------------------------------------------------
GROUND = [  # name, biome, trees, edge, ring or region id
    ("sea-folk", "Jungle", .7, 10, [[-2800, 500], [-2150, 500], [-2150, -1400], [-1900, -1560], [-1900, -1900], [-2800, -1800]]),
    # Reaches in under the Blight, which is laid over it, so that no clean country shows between their ragged edges.
    ("north-of-dhoom", "BlastedLands", 0, 40, [[-1300, 780], [-1000, 775], [-300, 770], [104, 775], [470, 805], [760, 760], [2200, 710], [4200, 670], [4250, 1450], [-1300, 1450]]),
    ("great-blight", "Blight", .6, 12, [[-1240, 770], [-1000, 735], [-811, 691], [-475, 691], [-75, 688], [594, 689], [830, 730], [2099, 700], [3000, 650], [4250, 605], [4250, 745], [2200, 785], [760, 835], [470, 880], [104, 850], [-300, 845], [-1000, 850], [-1240, 850]]),
    ("blasted-lands", "BlastedLands", 0, 40, "blasted-lands"),
    ("saldaean-north", "Steppe", .1, 50, [[-1235, 765], [-1000, 735], [-811, 690], [-560, 690], [-560, 520], [-850, 470], [-1260, 480]]),
    ("saldaean-south", "Forest", .5, 50, [[-1260, 480], [-850, 470], [-560, 520], [-520, 450], [-900, 170], [-1083, 40], [-1240, 190], [-1370, 250]]),
    # Gives way early north of Fal Dara: Malkier lies whole within the Blight (EotW 47 and 48).
    ("borderland-woods", "Conifer", .55, 40, [[-560, 690], [470, 688], [560, 662], [640, 672], [740, 720], [730, 440], [630, 400], [350, 372], [-70, 380], [-515, 399]]),
    ("arafel-plains", "Grassland", .15, 40, [[-60, 670], [400, 680], [400, 560], [163, 430], [-60, 395]]),
    ("western-kandor", "Steppe", .1, 40, "plain-of-lances"),
    ("shienar-west", "Farmland", .2, 30, [[378, 614], [565, 619], [512, 499], [251, 467]]),
    ("black-hills", "Forest", .6, 40, [[-605, 408], [-421, 317], [-201, 121], [-249, -37], [-425, 26], [-665, 221]]),
    ("hardan", "Forest", .4, 40, "hardan"),
    ("shienar-south", "Grassland", .1, 30, [[250, 462], [600, 480], [640, 400], [560, 335], [260, 350]]),
    ("almoth-plain", "Grassland", .12, 30, "almoth-plain"),
    ("caralain-grass", "Grassland", .08, 40, "caralain-grass"),
    ("arinelle-east", "Grassland", .08, 20, [[-1035, -20], [-850, -60], [-800, -330], [-872, -525], [-945, -512], [-1040, -440], [-1080, -300]]),
    ("tar-valon-lands", "Farmland", .15, 15, [[-40, 68], [62, 99], [47, -68], [-72, -92]]),
    ("cairhien-farms", "Farmland", .12, 40, [[46, -121], [457, -38], [457, -338], [197, -612], [5, -721]]),
    ("eastern-cairhien", "Grassland", .15, 40, [[457, -38], [702, 41], [613, -548], [188, -704], [457, -338]]),
    ("dumai-plain", "Grassland", .08, 20, [[52, -25], [135, -40], [205, -140], [190, -215], [120, -235], [48, -160]]),
    # Open for miles round the wells, with no more than clumps of trees (LoC 55). How far that goes is ours.
    ("dumais-field", "Grassland", .02, 3, [[128.8, -149.4], [127.9, -143.2], [122.0, -141.0], [116.6, -141.0], [110.7, -143.2], [109.8, -149.4], [112.5, -154.3], [116.2, -159.1], [122.4, -159.1], [126.1, -154.3]]),
    # Low wooded hills round the camp at Bethal (TPoD 8), and forest outside Abila (WH 1 and 2). How far either reaches is ours.
    ("bethal-hills", "Forest", .5, .7, [[-1093.88, -1145.0], [-1094.71, -1143.78], [-1095.93, -1142.49], [-1097.46, -1142.47], [-1098.32, -1143.77], [-1098.97, -1145.0], [-1098.79, -1146.62], [-1097.22, -1147.37], [-1095.8, -1146.92], [-1094.57, -1146.42]]),
    ("abila-woods", "Forest", .6, .9, [[-1081.61, -1300.4], [-1083.15, -1298.13], [-1084.4, -1296.94], [-1086.63, -1297.66], [-1087.82, -1298.46], [-1089.34, -1300.4], [-1088.21, -1302.38], [-1086.44, -1303.13], [-1084.28, -1303.8], [-1083.04, -1302.69]]),
    # Open ground round the stone arm, room enough for an army and for those who drill (ToM 18 and 24). How far it reaches is ours.
    ("sword-arm-field", "Grassland", .05, .8, [[-1082.09, -978.0], [-1082.93, -976.43], [-1083.82, -975.92], [-1085.49, -975.49], [-1086.73, -976.23], [-1087.74, -978.0], [-1086.55, -979.31], [-1085.59, -980.7], [-1083.87, -980.76], [-1082.98, -979.34]]),
    # A broad pasture (CoT 17), with trees about its edge that we put in by hand. And the bare ground round a lake (TPoD 17). How far they reach is ours.
    ("sisters-pasture", "Grassland", .02, .6, [[-6.4, -4.2], [-6.61, -3.41], [-7.32, -3.04], [-8.13, -2.87], [-8.67, -3.5], [-9.08, -4.2], [-8.71, -4.94], [-8.1, -5.44], [-7.29, -5.47], [-6.71, -4.92]]),
    ("lake-meadow", "Grassland", .02, .5, [[-544.9, -903.0], [-545.08, -902.33], [-545.68, -902.02], [-546.37, -901.87], [-546.82, -902.4], [-547.17, -903.0], [-546.86, -903.62], [-546.34, -904.05], [-545.65, -904.08], [-545.16, -903.61]]),
    # The king's deer park by Illian, on dry ground in the marsh. How far that reaches is ours.
    ("illian-park", "Grassland", .2, 1, [[-438.5, -1839.9], [-438.2, -1841.2], [-438.7, -1842.4], [-439.9, -1842.6], [-440.5, -1841.9], [-440.3, -1840.4], [-439.6, -1839.7]]),
    ("andor-farms", "Farmland", .15, 50, [[-771, -626], [-543, -650], [-143, -682], [-3, -638], [14, -772], [-166, -884], [-500, -827], [-717, -816]]),
    ("andor-west", "Grassland", .3, 40, [[-1214, -394], [-796, -580], [-728, -834], [-1243, -513]]),
    # Trees grow right up to the walls of Shadar Logoth and line the river below it (EotW 18, 20, 21). Two days east of the
    # river come thickly forested hills, then dense forest with glades (EotW 23). How wide the woods are is ours.
    ("arinelle-woods", "Forest", .85, 7, [[-1100, -428], [-1062, -412], [-1030, -426], [-992, -436], [-958, -444], [-946, -468], [-962, -486], [-990, -484], [-1012, -492], [-1048, -474], [-1088, -464]]),
    ("two-rivers", "Forest", .45, 10, "two-rivers"), ("waterwood", "Forest", .8, 4, "waterwood"), ("westwood", "Forest", .8, 3, "westwood"), ("mire", "Swamp", .15, 5, "mire"),
    ("two-rivers-farms", "Farmland", .15, 4, [[-1229, -576], [-1208, -583], [-1220, -670], [-1241, -662]]),
    ("westwood-edge", "Forest", .85, 1, [[-1223.9, -599.9], [-1224.5, -598.5], [-1225.8, -598.1], [-1227.2, -598.8], [-1227.6, -600.3], [-1226.9, -601.5], [-1225.4, -601.9], [-1224.3, -601.2]]), # the old sickhouse is deep among trees, no great way from the village (TSR 31)
    ("braem-wood", "Forest", .8, 12, "braem-wood"),
    ("domani-east", "Forest", .6, 30, [[-1394, 166], [-1297, 160], [-1384, -65], [-1347, -257], [-1495, -255]]),
    ("domani-coast", "Farmland", .15, 30, [[-1652, 125], [-1476, 124], [-1598, -189], [-1854, -203]]),
    ("paerish-swar", "Forest", .9, 15, "paerish-swar"), ("toman-head", "Forest", .55, 10, "toman-head"),
    ("taraboner-plain", "Steppe", .08, 40, [[-1777, -741], [-1518, -730], [-1513, -1363], [-1740, -1341]]),
    ("tanchico-lands", "Farmland", .15, 25, [[-1900, -918], [-1766, -934], [-1755, -1085], [-1833, -1079]]),
    ("taraboner-east", "Forest", .5, 25, [[-1560, -1110], [-1490, -1120], [-1470, -1210], [-1490, -1290], [-1560, -1270]]),
    ("amadician-farms", "Farmland", .15, 30, [[-1449, -1272], [-958, -1230], [-1059, -1370], [-1368, -1491]]),
    ("ghealdan-woods", "Forest", .55, 30, "ghealdan"), ("forest-of-shadows", "Forest", .9, 15, "forest-of-shadows"), ("dhallin-forest", "Forest", .85, 12, "dhallin-forest"),
    ("shadow-coast", "Forest", .6, 25, "shadow-coast"),
    ("altaran-coast", "Farmland", .15, 30, [[-1186, -1737], [-1114, -1623], [-1070, -1515], [-949, -1428], [-860, -1664]]),
    ("altaran-north", "Forest", .5, 30, [[-1038, -1215], [-965, -1120], [-915, -1020], [-740, -1015], [-695, -1085], [-730, -1150], [-860, -1160], [-960, -1260], [-985, -1375], [-1062, -1400], [-1058, -1330]]),
    ("altaran-middle", "Forest", .35, 25, [[-1085, -1440], [-1005, -1370], [-949, -1380], [-880, -1470], [-900, -1600], [-1010, -1610], [-1085, -1560]]),
    ("altaran-east", "Grassland", .35, 30, [[-949, -1428], [-895, -1194], [-717, -1093], [-750, -1656], [-860, -1664]]),
    ("malden-ridges", "Grassland", .2, 10, [[-918, -1168], [-880, -1158], [-862, -1185], [-872, -1214], [-905, -1210]]),
    ("jehannah-road-plain", "Grassland", .08, 12, [[-960, -1022], [-900, -1012], [-800, -1038], [-800, -1078], [-870, -1068], [-955, -1052]]),
    ("murandian-hills", "Grassland", .2, 30, "murandy"),
    ("illian-west", "Forest", .45, 25, [[-706, -1318], [-539, -1224], [-364, -1182], [-317, -1385], [-470, -1464], [-695, -1429]]),
    ("illian-heath", "Grassland", .12, 25, [[-700, -1470], [-480, -1490], [-330, -1430], [-300, -1620], [-460, -1650], [-680, -1600]]),
    ("illian-marsh", "Swamp", .1, 25, [[-452, -1671], [-344, -1633], [-213, -1651], [-221, -1758], [-465, -1858]]),
    ("maredo", "Grassland", .05, 40, [[-319, -999], [19, -950], [95, -1327], [105, -1519], [-306, -1639], [-293, -1311]]),
    ("kintara-foothills", "Forest", .6, 4, [[-250, -1204], [-195, -1174], [-165, -1153.5], [-156, -1156], [-142, -1156.1], [-122, -1149], [-88, -1116], [-42, -1094], [-38, -1058], [-140, -1100], [-242, -1158]]),
    ("haddon-mirk", "Forest", .95, 20, "haddon-mirk"),
    # Three lords' houses stand deep in forest, and a fourth looks over it from its hill (CoT prologue, KoD prologue, TPoD 11, TFoH 13). How wide the woods are is ours.
    ("osanas-forest", "Forest", .85, 7, [[-1582, -190], [-1592, -177], [-1606, -174], [-1624, -174], [-1630, -182], [-1632, -196], [-1624, -204], [-1607, -210], [-1590, -204]]),
    ("royal-lodge-forest", "Forest", .8, 6, [[-1375, -1394], [-1384, -1385], [-1393, -1381], [-1406, -1379], [-1410, -1388], [-1415, -1398], [-1405, -1406], [-1393, -1411], [-1380, -1404]]),
    ("sienda-forest", "Forest", .75, 6, [[-1180, -1268], [-1190, -1261], [-1198, -1254], [-1218, -1251], [-1234, -1257], [-1251, -1264], [-1249, -1281], [-1246, -1294], [-1235, -1296], [-1224, -1284], [-1203, -1280], [-1182, -1277]]),
    ("marriage-knife-woods", "Forest", .6, 5, [[-1066, -1543], [-1073, -1532], [-1084, -1531], [-1092, -1541], [-1090, -1555], [-1080, -1560], [-1069, -1555]]), # the road south from Salidar runs through forest (LoC 47); how far is ours
    ("tairen-farms", "Farmland", .12, 25, "tear"),
    ("tairen-grass", "Grassland", .04, 5, [[124, -1440], [250, -1435], [420, -1425], [540, -1365], [600, -1420], [605, -1540], [520, -1600], [330, -1620], [215, -1590], [122, -1545]]),
    ("tear-flats", "Farmland", .08, 2, [[104, -1494], [117, -1493], [122, -1506], [119, -1518], [108, -1526], [98, -1510]]),
    ("fingers-of-dragon", "Swamp", .3, 8, "fingers-of-dragon"), ("drowned-lands", "Drowned", .5, 15, "drowned-lands"),
    ("mayene-peninsula", "Farmland", .3, 10, [[661, -1638], [771, -1697], [784, -1873], [737, -1866]]),
    ("aiel-waste", "Desert", 0, 35, [[860, 690], [2200, 735], [2070, 440], [1975, 130], [1735, -180], [1860, -636], [2040, -1400], [1000, -1260], [720, -1200], [760, -900], [830, -500], [850, 0]]),
    ("termool", "Desert", 0, 30, [[720, -1200], [1000, -1260], [2040, -1400], [2130, -1720], [2190, -1950], [1950, -2000], [900, -1800], [860, -1680], [850, -1500]]),
    ("sharan-north", "Steppe", .1, 80, [[2236, 740], [4100, 640], [4450, 380], [4000, 200], [2050, 250]]),
    ("sharan-west", "Jungle", .7, 120, [[2050, 250], [2600, 150], [2800, -1500], [3000, -3700], [2700, -3400], [2350, -2350], [2190, -1900], [2080, -1400], [1900, -636], [1760, -180]]),
    ("sharan-terraces", "Farmland", .3, 120, [[2600, 150], [3950, 150], [4120, -1200], [4250, -2000], [3800, -2800], [4150, -3180], [3500, -3450], [2900, -3500], [2700, -1500]]),
    ("seanchan-far-north", "Conifer", .6, 120, [[-15500, 1050], [-12650, 1200], [-13100, 0], [-14000, -500], [-15400, -300]]),
    ("seanchan-north", "Forest", .6, 120, [[-15400, -300], [-14000, -500], [-13150, 0], [-13900, -1800], [-14700, -2900], [-15500, -3400]]),
    ("lesser-blight", "Blight", .5, 30, "lesser-blight"),
    ("seanchan-reach", "Forest", .5, 150, [[-12900, 450], [-11700, 350], [-12000, -1200], [-13200, -1000]]),
    ("seanchan-court", "Farmland", .2, 150, [[-13300, -1000], [-12200, -1000], [-12500, -2600], [-14000, -2900]]),
    ("seanchan-equator", "Desert", 0, 200, [[-15900, -3400], [-14200, -3300], [-14000, -4000], [-15900, -4100]]),
    ("seanchan-plains", "Grassland", .15, 250, [[-16600, -4100], [-14000, -3400], [-10600, -3700], [-10600, -5600], [-13300, -5600], [-16500, -5500]]),
    ("seanchan-south", "Conifer", .5, 200, [[-16500, -5500], [-13300, -5600], [-10700, -5600], [-12400, -6750], [-13800, -6750], [-16200, -6300]]),
    ("maram-kashor-ground", "Steppe", .15, 8, [[-12040, -5890], [-11920, -5910], [-11800, -5830], [-11800, -5710], [-11900, -5700], [-12040, -5790]]),  # dry, with towering lumma trees (TGS prologue)
    ("mad-lands", "Steppe", .05, 200, [[-1700, -5000], [-300, -4450], [900, -4850], [1300, -5350], [1000, -5900], [-1550, -5700]]),
    ("mad-lands-ash", "BlastedLands", 0, 150, [[-900, -5000], [1000, -4900], [900, -6050], [-900, -6000]]),
    ("southern-sea-folk-isles", "Jungle", .7, 10, [[1200, -2800], [1650, -2800], [1650, -3100], [1200, -3100]]),
    ("far-aryth-isles", "Jungle", .6, 10, [[-3500, -3600], [-3100, -3600], [-3100, -4000], [-3500, -4000]]),
    ("southern-isles", "Jungle", .7, 10, [[-1500, -1880], [800, -2000], [800, -2250], [-1500, -2250]]),
    # Open grass between the Mora and the Erinin, and over the river on Polov Heights, with woods to the east (ToM 56, AMoL 5 and 36).
    ("merrilor-woods", "Forest", .8, .4, [[160.3, 424], [160.45, 420], [160.35, 417], [160.8, 413.6], [166, 411], [169, 416], [168, 423], [164, 426]]),
    ("merrilor-grass", "Grassland", .02, .3, [[151.5, 424], [156, 426], [161, 424.5], [160.3, 421.5], [160.2, 418.5], [160.1, 416], [160.7, 413.4], [155.5, 414.6], [151.5, 416.5]]),
    ("amayar-fields", "Farmland", .12, 8, [[-2256, -1630], [-2226, -1616], [-2190, -1628], [-2182, -1660], [-2212, -1684], [-2250, -1676]]),  # fields on every hillside round the great hand (WH 35), far inland
]
# Feet from valley floor to crest in low country, and why. Flat land is a finding: what has no entry rolls as its
# kind of ground does (RELIEF in tools/bake/field.py), a little more here and less there. The feet are ours throughout.
RELIEF = {
    # Told as flat or nearly so
    "tear-flats": (25, "told: the city of Tear stands on flat land with barely a bump (TDR 48)"),
    "tairen-farms": (70, "inferred: low, wet farmland, from the flat land at the city. The books never say how it lies"),
    "arinelle-east": (35, "told: flat grassland on the river's east bank below the hills, and flat round the Tower of Ghenjei (TEotW 24; TSR 28)"),
    "illian-heath": (40, "told: flat heath with a few wooded hills and one long ridge (TPoD 13). Where it lies is inferred"),
    "maredo": (85, "told: rolling, but so low that a rise of fifty feet counts as a tall hill (LoC 4), and flat to the horizon south of Far Madding (WH 23)"),
    "altaran-coast": (130, "told: north of Ebou Dar much flatter than the Rhannon Hills, yet rolling, with rises of a hundred feet (TPoD 3)"),
    "merrilor-grass": (22, "inferred: from a rock a hundred feet high one sees the whole field, and a hill of forty feet commands it (AMoL 36 and 37)"),
    "shienar-south": (90, "told: gently rolling flatland with shallow streams, and never more than a low rise (TGH 10)"),
    "taraboner-plain": (120, "inferred from the plains named there"),
    "almoth-plain": (110, "inferred from the name. The books never say how flat it is"),
    "arafel-plains": (160, "told: grassy plains"),
    # Told as rolling
    "dumai-plain": (150, "told: four days north-west of Cairhien the forested hills sink to rolling plains, with long ridges and low hills that hide more than they seem to (LoC 54, 55)"),
    "tairen-grass": (380, "told: east of Tear's farms a rolling, hilly grassland as far as the eye can see (TSR 18)"),
    "jehannah-road-plain": (220, "told: a rolling plain with few trees on high ground north of the Jehannah Road (ToM 2, 4)"),
    "tar-valon-lands": (240, "told: a rolling plain of slow swells with low hills and hidden valleys, relatively flat beside Dragonmount"),
    "caralain-grass": (240, "told: a great plain of rolling grass, with hills and ridges in it"),
    "andor-farms": (300, "told: rolling plains round Caemlyn, and low hills on the road from Whitebridge"),
    "andor-west": (320, "told: the road east of Baerlon runs two days through low hills, then the land levels out (TEotW 18). That it rolls on as far as Whitebridge is ours"),
    "altaran-east": (330, "told: rolling farm country, low hills"),
    "amadician-farms": (330, "told: hills that grow a little higher towards the west"),
    "braem-wood": (320, "ours"),
    # Told as hills
    "altaran-north": (360, "told: low, wooded hills for days on end from the Eldar to Salidar and beyond (TFoH 26, 49)"),
    "altaran-middle": (400, "told: round Coramen and Jurador the road winds between hills and over wooded ridges (CoT 28, 29)"),
    "taraboner-east": (420, "told: forested hills with flat grassy valleys among them, towards the Amadician border (KoD prologue)"),
    "toman-head": (420, "told: low hills, some wooded and some nearly bare, inland from Falme (TGH 40, 44, 46)"),
    "malden-ridges": (560, "told: ridge country, like long treeless hills one behind another (CoT 8)"),
    "saldaean-north": (350, "told: near the Blight the land is scarred with broken ravines (ToM prologue). How far south is ours"),
    "cairhien-farms": (460, "told: wooded hills round the city, lower to the north-west"),
    "eastern-cairhien": (480, "told: bare hills where the farms were given up"),
    "murandian-hills": (550, "told for the end of the Cumbar Hills: ridges and mounds, some of them hundreds of feet high, and wide valleys (ACoS 11). Inferred for the rest"),
    "kintara-foothills": (600, "told: forested hills that come down to about a mile from Far Madding's lake (WH 23, 35)"),
    "ghealdan-woods": (500, "told: fields on hillsides, forested hills"),
    "illian-west": (500, "told: forested hills west of the plains"),
    "shienar-west": (500, "told: hills that slow an army on foot"),
    "borderland-woods": (600, "told: wide rolling highlands in Kandor, hills towards Arafel"),
    "western-kandor": (750, "told: steep, weathered hills on the Plain of Lances (ToM 7). The Companion calls it flat, and the novels win"),
    "domani-east": (600, "told: hills and short peaks"),
    "aiel-waste": (520, "told: dry gullies, hollows and hills"),
    "termool": (170, "inferred: a sea of sand"),
}
UPLANDS = [
    # Low rather than high: seagoing ships berth at Tear, and the river's delta begins just below it (TDR 48). The feet are ours.
    ("erinin-lowland", 40, 150, [[75, -1435], [170, -1435], [230, -1540], [260, -1720], [-40, -1720], [35, -1560]]),
    ("waste-upland", 3500, 80, [[870, 690], [2130, 700], [1950, 150], [1700, -200], [1800, -900], [860, -1000]]),
    ("borderland-upland", 1800, 120, [[-560, 680], [760, 700], [740, 480], [-70, 420], [-500, 450]]),
    ("shara-upland", 3000, 200, [[2250, 550], [3700, 500], [3700, -1500], [2600, -1500]]),
    ("seanchan-upland", 2500, 250, [[-15300, -3900], [-12700, -4000], [-12800, -5200], [-15400, -5300]]),
    ("andor-west-upland", 900, 60, [[-1214, -412], [-874, -589], [-818, -785], [-1255, -678]]),
]

# ---- Areas: every spot on the map belongs to the area of its nearest seed ----------------------------
AREAS = {
    "tar-valon": ("Tar Valon", [[0, 0], [-54, -14], [53, 85], [37, -82], [-27, 104]]),
    "two-rivers": ("The Two Rivers", [[-1223, -600], [-1217, -671], [-1147, -661], [-1253, -615], [-1220, -571]]),
    "andor-east": ("Eastern Andor", [[-231, -741], [-156, -624], [-44, -709], [-355, -745], [-475, -737], [-174, -855], [-376, -639], [-311, -849], [-31, -811]]),
    "andor-west": ("Western Andor", [[-755, -743], [-936, -644], [-1057, -560], [-1180, -443], [-1050, -442], [-935, -525], [-1052, -642], [-634, -732], [-906, -767], [-1287, -429], [-1359, -644], [-1292, -266]]),
    "caralain-black-hills": ("Caralain Grass and the Black Hills", [[-480, -292], [-726, -265], [-285, -343], [-377, 144], [-197, 42], [-562, 284], [-726, 69], [-877, -125], [-231, -491], [-587, -472], [-94, 275], [-866, 129], [-1162, 48], [-1193, -129]]),
    "saldaea": ("Saldaea", [[-817, 622], [-930, 555], [-1103, 541], [-1097, 713], [-973, 297], [-1231, 330], [-755, 419], [-920, 646]]),
    "kandor-arafel": ("Kandor and Arafel", [[-291, 607], [-462, 604], [-438, 475], [-165, 509], [124, 577], [4, 594], [209, 571], [31, 426], [99, 394], [-8, 674], [240, 679]]),
    "shienar": ("Shienar", [[536, 578], [598, 650], [464, 664], [682, 599], [767, 554], [682, 497], [364, 492], [739, 627], [286, 323], [472, 316]]),
    "blight": ("The Great Blight", [[305, 1137], [-1074, 950], [-787, 837], [-351, 871], [93, 879], [414, 831], [608, 793], [756, 832], [1300, 900], [1900, 930], [2600, 900], [3400, 900], [4050, 900], [3900, 1250], [-665, 1167], [853, 1232], [2000, 1250], [3000, 1200]]),
    "arad-doman": ("Arad Doman", [[-1793, 4], [-1548, -15], [-1434, 122], [-1743, -196], [-1482, -170]]),
    "almoth-toman-head": ("Almoth Plain and Toman Head", [[-1623, -479], [-1870, -545], [-2024, -563], [-1416, -344], [-1515, -580], [-1688, -364]]),
    "tarabon": ("Tarabon", [[-1855, -1004], [-1684, -950], [-1671, -1215], [-1528, -912], [-1535, -1186], [-1661, -791]]),
    "amadicia": ("Amadicia", [[-1291, -1306], [-1085, -1304], [-1421, -1312], [-1268, -1297], [-1350, -1458], [-1124, -1438], [-1587, -1524], [-1394, -1663], [-1740, -1801], [-1630, -1688]]),
    "ghealdan": ("Ghealdan", [[-1130, -966], [-1003, -953], [-916, -1117], [-1265, -937], [-1275, -1120], [-1063, -840], [-1383, -1020]]),
    "altara": ("Altara", [[-1048, -1704], [-1006, -1494], [-956, -1358], [-898, -1567], [-816, -1336], [-789, -1530], [-751, -1163], [-846, -1213], [-1131, -1719]]),
    "murandy": ("Murandy", [[-585, -1039], [-487, -976], [-435, -936], [-618, -942], [-389, -1079]]),
    "illian": ("Illian", [[-447, -1831], [-393, -1541], [-480, -1348], [-614, -1305], [-361, -1743], [-582, -1577]]),
    "cairhien": ("Cairhien", [[248, -303], [120, -154], [477, -192], [624, -123], [444, 14], [209, -522], [468, -454], [95, -485], [619, 49], [103, -705], [524, -596], [294, -851], [133, -986]]),
    "tear-mayene": ("Tear, Mayene and the Plains of Maredo", [[129, -1513], [373, -1471], [491, -1599], [756, -1836], [310, -1187], [477, -1139], [155, -1198], [688, -1495], [-146, -1156], [-167, -1504], [-3, -1221], [8, -1578], [-34, -1057]]),
    "spine": ("The Spine of the World", [[760, 700], [795, 560], [795, 400], [770, 200], [745, -20], [735, -180], [725, -400], [700, -650], [655, -900], [625, -1100], [600, -1270]]),
    "aiel-waste": ("The Aiel Waste", [[960, -550], [1000, -250], [950, 50], [1000, 400], [1400, 500], [2010, 600], [1400, 0], [1400, -450], [1000, -950], [1500, -1000], [900, -1450], [1400, -1500], [1100, -1700], [1650, 350], [1895, 300], [1740, 0], [1600, -200], [1730, -636], [1820, -1000], [1916, -1407], [2010, -1800]]),
    "shara": ("Shara", [[2310, 600], [2195, 300], [2040, 0], [1890, -200], [2030, -636], [2120, -1000], [2216, -1407], [2310, -1800], [2600, 200], [3300, 200], [4100, 350], [2700, -800], [3500, -800], [2700, -1700], [3600, -1700], [4100, -2000], [2600, -2500], [3400, -2700], [3000, -3400], [3900, -3000], [2850, 600], [3600, 600]]),
    "seanchan-north": ("Northern Seanchan", [[-15200, 200], [-14600, 800], [-13900, 900], [-13130, 1000], [-15100, -700], [-15100, -1500], [-15100, -2400], [-15300, -3050], [-14600, -2750], [-14250, -2250], [-13950, -1430], [-13600, -340], [-13130, 520], [-14300, -600], [-15420, -1550]]),
    "seanchan-south": ("Southern Seanchan", [[-14860, -3240], [-13960, -2540], [-13560, -1570], [-13200, -470], [-12750, 370], [-12200, 200], [-12300, -700], [-12700, -1700], [-13100, -2700], [-13800, -3300], [-12400, -3450], [-13500, -4200], [-11500, -4600], [-12300, -4900], [-15300, -3750], [-15800, -4900], [-14800, -4600], [-14300, -5300], [-12900, -5000], [-11600, -5700], [-12900, -6300], [-15500, -5900], [-14300, -6100], [-11000, -5000], [-12100, -4200], [-12120, -2800]]),
    "aryth-isles": ("The Sea Folk isles", [[-2360, 270], [-2550, -50], [-2620, -400], [-2620, -700], [-2620, -1000], [-2450, -1350], [-2220, -1650], [-1900, -1980], [-1620, -2050], [-1350, -1950], [-700, -2050], [-100, -2060], [600, -2090]]),
    "land-of-madmen": ("Land of the Madmen", [[-800, -5300], [0, -5100], [800, -5200], [900, -5900], [0, -6100], [-700, -5900]]),
}
LAST_AREA = ("open-seas-ice", "The open seas and the ice")
SEA_SEEDS = [[-1650, 685], [-2050, 60], [-2300, -640], [-2100, -1150], [-1700, -1850], [-900, -1830], [-1700, 1264], [-3200, -400], [-2900, -1600], [-3000, 300], [-1600, -2600], [-100, -1850], [420, -1850], [-300, -2700], [1050, -2050], [1700, -2150],
             [1300, -2900], [1900, -2700], [2500, -4200], [3700, -4000], [4750, -2500], [4750, -700], [4850, 500], [4600, 900], [0, 1700], [2000, 1700], [-1500, 1700], [3800, 1700], [0, -4200], [1900, -5500], [-2100, -5500], [0, -7000],
             [-11300, 700], [-11400, -900], [-11200, -2100], [-11100, -3500], [-10300, -4000], [-10100, -5000], [-10700, -6400], [-12000, -7100], [-13800, -7200], [-15500, -7000], [-16900, -5700], [-16850, -3600], [-16100, -2000], [-16200, 300], [-14500, 1700], [-12500, 1700]]

CULTURE = {  # region -> building kit
    "two-rivers": "two-rivers", "andor": "andoran", "shienar": "shienaran", "arafel": "arafellin", "kandor": "kandori", "saldaea": "saldaean", "malkier": "malkieri", "cairhien": "cairhienin",
    "tar-valon": "tar-valon", "arad-doman": "domani", "tarabon": "taraboner", "amadicia": "amadician", "ghealdan": "ghealdanin", "altara": "altaran", "murandy": "murandian", "illian": "illianer",
    "tear": "tairen", "toman-head": "toman-head", "aiel-waste": "aiel", "shara": "sharan", "seanchan": "seanchan", "seanchan-north": "seanchan", "seanchan-south": "seanchan",
    "sea-folk-islands": "seafolk", "aile-somera": "seafolk", "aile-jafar": "seafolk", "aile-dashar": "seafolk", "great-blight": "shadow", "blasted-lands": "shadow",
}
CULTURE_OF = {"siege-tar-valon-road": "andoran", "siege-erinin-road": "andoran", "siege-far-madding-road": "andoran", "siege-caemlyn-road": "andoran", "siege-west": "andoran", "siege-north": "andoran", "siege-south-east": "andoran", "siege-south-west": "andoran", "show-sienda": "amadician", "show-samara": "ghealdanin", "show-ebou-dar": "altaran", "show-jurador": "altaran", "show-runnien-crossing": "altaran", "show-maderin": "altaran", "mist-camp": "shienaran", "bethal-camp": "two-rivers", "abila-camp": "two-rivers", "brytan-camp": "two-rivers", "jehannah-road-camp": "two-rivers", "sword-arm-camp": "two-rivers", "malden-camp": "aiel", "malden-windmills": "altaran", "rebel-siege-camp": "tar-valon", "rebel-snow-camp": "tar-valon", "rebel-lake": "murandian", "salidar-camp": "tar-valon", "raens-camp": "tuathaan", "two-rivers-camp": "tuathaan", "almizar-camps": "tuathaan", "ebou-dar-camps": "tuathaan", "mayene": "mayener", "shadar-logoth": "aridhol", "tremalking": "seafolk", "qaim": "seafolk", "cindaking": "seafolk", "far-madding": "generic", "manetheren-city": "generic", "londaren-cor": "generic"}
LANDMARK = {"white-tower": "white-tower", "tar-valon": "tar-valon", "dragonmount": "dragonmount", "stone-of-tear": "stone-of-tear", "whitebridge": "white-bridge", "shayol-ghul": "shayol-ghul",
            "tower-of-ghenjei": "tower-of-ghenjei"}

# ---- Invented details, by place: what, why, and the real-world work it is modelled on, or None for a plain guess ----
# How far the wood of a stedding reaches, in miles, where something open lies close by. Merrilor's field is hardly a mile from Sholoon.
WOOD_MILES = {"stedding-sholoon": 1.6}
STEDDING = { # what src/layers/settlements/stedding.ts makes up, by status
    "inhabited": ("How big its town is, and where each Great Tree, house and path in it stands.",
                  "Only Stedding Tsofu is described. We give the others the same things: a stump in the middle, a hall under a hill, and houses in grassy mounds. Their number fits the Companion's twelve thousand Ogier to a stedding on average, and far fewer in Tsofu. Each has a Waygate just outside, but on which side is ours, and so is the low stone coping round it, which is told of Tsofu's alone.", None),
    "abandoned": ("The low humps where houses were, the old trees, and on which side the Waygate stands.",
                  "The books tell little of stedding that the Ogier left, but every one has a Waygate just outside. Ituralde's has massive oaks, and we give the others the same. None that people visit is said to have Great Trees, so we draw none.", None),
    "blighted": ("The bare humps where houses were, and on which side the Waygate stands.", "The books say only that the Blight swallowed it, and when.", None),
}
# The same for regions, each with its basis. Why Seanchan has this size: "Seanchan" in docs/WORLD.md.
REGION_FILLS = {
    # The Waygates by themselves. What is round each is in src/layers/settlements/waygates.ts.
    "illian-waygate": [
        ("The size of the king’s park, its fence of oak boards, the ride through it and the thicket round the Waygate.",
         "The book says only that the king hunts his deer there and that nobody may come in without leave. Kings in England kept deer behind such fences.",
         {"work": "Medieval deer park", "author": "Wikipedia contributors", "note": "how deer parks were fenced and kept", "url": "https://en.wikipedia.org/wiki/Medieval_deer_park"}),
        ("The stump of a Great Tree, where the king waits with his bow.", "No book says that anything is left of the trees. We wanted one place where a visitor can see how big they were.", None),
    ],
    "ebou-dar-waygate": [
        ("The fold that shepherds have built against the Waygate’s smooth back.", "No book comes here. The land round Ebou Dar is farms, pasture and olive groves, and a wall that is there already saves a day’s work.", None),
    ],
    "maradon-waygate": [
        ("The rings in the grass where great trunks rotted away.", "No book comes here, or says what became of this grove.", None),
    ],
    "katar-waygate": [
        ("The wood round the Waygate is cut for charcoal, one patch each year, and two stacks are burning under their skins of earth.",
         "No book comes here. Katar lives by its forges, and before coal, a town of smiths needed a great deal of wood that was cut and left to grow again.",
         {"work": "Coppicing", "author": "Wikipedia contributors", "note": "woods cut in turn for charcoal and iron", "url": "https://en.wikipedia.org/wiki/Coppicing"}),
    ],
    "new-braem-waygate": [
        ("The humps and the bits of wall under the trees.", "Braem fell in the Trolloc Wars, and the books never say what is left of it.", None),
    ],
    "tear-waygate": [
        ("The fire and the shelter of the guards.", "The book only says that there is a guard.", None),
    ],
    "fal-dara-waygate": [
        ("How the Waygate is walled up, and the guard’s house beside it.", "Lord Agelmar says that he will see to it, and the book never goes back to look.", None),
    ],
    "manetheren-waygate": [
        ("How far the Waygate is from the middle of the city, and which way it faces.", "The book gives the slope, the valley and the river below.", None),
    ],
    "cairhien-waygate": [
        ("How the manor and its garden are laid out.", "The book leads us through at night. We gave the manor the same plan as Lord Barthanes’ palace in the city.", None),
    ],
    "seanchan": [
        {"what": "It is drawn about 7,950 miles from north to south, half of what it is told to be.",
         "why": "The guide gives about 4,000 leagues, or 16,000 miles. That is further than from pole to pole. So we kept what the figure is there to say: a land larger than the main continent, taller than it is wide, and on both sides of the equator. "
                "Its full width of 1,500 leagues is kept, and open sea lies before the ice, as on the guide's world map. The guide calls it much larger than the main continent. Ours is about a fifth larger, south of the Blight.",
         "basis": "inferred", "src": [{"book": "World", "ch": 15}, {"book": "Map", "note": "1997 Guide world map; coarse reading, rounded"}]},
        {"what": "How the south narrows, and the shape and length of its capes.",
         "why": "The guide's maps show capes and deep gulfs there, but on a land of another shape. These are our own.", "basis": "guess", "src": []},
    ],
    "southern-ice-cap": [
        {"what": "Every bay and tongue of the ice edge.",
         "why": "The guide says only that the ice comes within 500 miles of the Land of the Madmen. Its map shows wide open sea between the ice and Seanchan, and so does ours.", "basis": "guess", "src": []},
    ],
}
# Every city of Seanchan without words of its own in FILLS. settlements/named.ts seats the houses.
BLOOD = [("The two houses of the Blood, and how every house here looks.", "The books say that the Blood rule here, and never describe a house or a palace in Seanchan.", None)]
FILLS = {
    "fal-moran": [
        ("The hill, the streets that bend on their way up, the market square inside each gate, the inner wall, and the whole of the Royal Palace.",
         "No book describes the city. In many a castle town of Japan the streets turned on their way to the lord’s gate, to slow an enemy down, and Fal Moran does the same here.", None),
    ],
    "towers-of-midnight": [
        ("Twelve of the towers stand in a ring, with the thirteenth and tallest in the middle. Their height, their shape and the paths between them are ours too.",
         "The books give their number, the rough black marble and the bare plain round them, and say nothing of how they stand.", None),
    ],
    "seandar": [
        ("The Court of the Nine Moons stands in the middle of the city, with houses of the Blood beside it. How all of them look is ours.",
         "The books name the palace and its Crystal Throne. They never describe it, or say where in the city it is.", None),
    ],
    "artur-hawkwing-statue-ruin": [
        ("How many pieces of the statue there are, where they lie, how big the statue was, and where the Waygate of this stedding was, which we leave out.",
         "The books tell of boulders as big as houses, an eye larger than a man's head, and four fingers that hide people and a horse. No other piece is described.", None),
    ],
    "al-thor-farm": [
        ("How far apart the buildings stand, which way they face, and the shape of the fields, the garden and the cart track.",
         "The books give the buildings and how they are grouped, a field of tabac, a vegetable garden and rows of fruit trees towards the road, but no measures.", None),
    ],
    "aybara-farm": [
        ("How many buildings there are, where they stand, and how far the hill with the apple trees is from the house.",
         "The books call the farm sprawling, say who lives on it, and give the hill and its trees. Nothing else about it is described.", None),
    ],
    "al-seen-farm": [
        ("Where each barn and shed stands, which way the house faces, and the shape of the pond and the yards.",
         "The books count the barns and the curing sheds and name every kind of animal, but give no plan and no measures.", None),
    ],
    "tear-city": [
        ("The city stands on the east bank of the Erinin.",
         "The books disagree. One line in the novels, and the Companion, put its docks on the west bank. But travellers from Illian, to the west, arrive by ferry, and the ride east from the city meets no river.", None),
    ],
    "emonds-field": [
        ("Each cottage stands at the front of its own hedged or walled plot, with a shed and a kitchen garden behind it.",
         "The books give short rows of thatched frame houses but not their plots. This is how English villages were laid out.",
         {"work": "Introductions to Heritage Assets: Medieval Settlements", "author": "Historic England", "note": "house plots in medieval villages",
          "url": "https://historicengland.org.uk/images-books/publications/iha-medieval-settlements/heag210-medieval-settlements"}),
        ("Master Thane's mill has a weir, a pond and a race that turns its wheel.",
         "The books put the mill on the Winespring Water. Mills on small streams needed stored water.",
         {"work": "Introductions to Heritage Assets: Mills", "author": "Historic England", "note": "water supply of mills",
          "url": "https://historicengland.org.uk/images-books/publications/iha-mills/heag212-mills"}),
        ("Some willows below the Green are lopped above head height.",
         "The books line the stream with willows. Lopping them high kept new shoots away from cattle and gave rods for fences and baskets.",
         {"work": "Pollards", "author": "Wikipedia contributors", "note": "why willows were pollarded", "url": "https://www.wikiwand.com/en/articles/Pollards"}),
        ("Where each house and the smithy stand, and every distance in the village.",
         "The books place only the Green, the spring, the bridges, the roads, the inn and the mill.", None),
    ],
    "seven-towers": [
        ("Where each tower stands, how much is left of it, the small lakes between them and the streets of the city.",
         "The books tell of seven broken stumps with lakes round them, and of a city that had lakes and a thousand gardens. They don’t say how wide it was or what else is left. Here, low walls and bits of paving show where people lived.", None),
        ("The island with its ring of arches, and that the Crowning Stone lay there.",
         "The lords of Malkier laid their rods on the Stone to choose a king. Where it stood isn’t told.", None),
    ],
    "malkier-borderfort": [
        ("How many forts there were, the ground round this one, and its square walls with a round tower on each corner.",
         "The books never describe one. They say that Malkier had Borderforts, and that nearly all the soldiers were taken out of them before the Trollocs came. Square walls and corner towers are an old and simple way to hold a border with few people.", None),
    ],
    "malkier-borderfort-west": [
        ("How many forts there were, the ground round this one, and its square walls with a round tower on each corner.",
         "The books never describe one. They say that Malkier had Borderforts, and that nearly all the soldiers were taken out of them before the Trollocs came. Square walls and corner towers are an old and simple way to hold a border with few people.", None),
    ],
    "malkier-borderfort-east": [
        ("How many forts there were, the ground round this one, and its square walls with a round tower on each corner.",
         "The books never describe one. They say that Malkier had Borderforts, and that nearly all the soldiers were taken out of them before the Trollocs came. Square walls and corner towers are an old and simple way to hold a border with few people.", None),
    ],
    "shadar-logoth": [
        ("How large the city is, the line of its walls, the plan of its streets, and every palace without a name.",
         "The books never give its size. Two miles across is our choice for a capital of its time. They tell of walls, a gate, broad streets and about a dozen places, but not of how these lie to each other.", None),
    ],
    "river-kings": [
        ("How many rulers there are, and how wide the river is between them.", "The books give half a mile of them on both banks, each a hundred feet high.", None),
    ],
    "manetheren-city": [
        ("Where each lump of melted stone lies, and how far the remains reach.", "The books say only what the ground looks like there.", None),
    ],
    "londaren-cor": [
        ("Where the stumps of columns and the worked stones lie among the trees.", "The books tell of scraps of some grand building and of a stone sword that stands in the ground.", None),
    ],
    "mist-camp": [
        ("How many huts there are and where, how long and deep the hollow is, and which way the stream leaves it.", "The book gives a deep oval bowl, a narrow way in, a spring at the far end, about a dozen huts in sight and some others. We made it a third of a mile long.", None),
    ],
    "bethal-camp": [
        ("How the camp lies round its hill, and how high the hill is.", "The book puts the Aiel on the crest, the Mayeners in the meadow below and the Two Rivers men round the curve. It has no measures.", None),
    ],
    "abila-camp": [
        ("Where three of the four camps lie, and how high the hill is.", "The book gives half a mile from the hilltop to the Two Rivers men, and a hill with a flat top beside a stream. The rest is ours.", None),
    ],
    "brytan-camp": [
        ("How wide the ring is, and how many huts, tents and carts are in it.", "The book gives the order of its parts and the depth of the stakes. Several thousand animals and the men who came with them have to fit.", None),
    ],
    "siege-tar-valon-road": [
        ("Where each noble's clump of tents is, and how many tents there are.", "The book gives about five thousand soldiers and as many others, in clumps of every size. We show some of the tents.", None),
    ],
    "siege-erinin-road": [
        ("Which Houses camp here, and how the camp is laid out.", "The books show one camp from a hill and ride through another without naming it. The rest are like those two here.", None),
    ],
    "siege-far-madding-road": [
        ("Which Houses camp here, and how the camp is laid out.", "The books show one camp from a hill and ride through another without naming it. The rest are like those two here.", None),
    ],
    "siege-caemlyn-road": [
        ("Which Houses camp here, and how the camp is laid out.", "The books show one camp from a hill and ride through another without naming it. The rest are like those two here.", None),
    ],
    "siege-west": [
        ("Which Houses camp here, and how the camp is laid out.", "The books show one camp from a hill and ride through another without naming it. The rest are like those two here.", None),
    ],
    "siege-north": [
        ("Which Houses camp here, and how the camp is laid out.", "The books show one camp from a hill and ride through another without naming it. The rest are like those two here.", None),
    ],
    "siege-south-east": [
        ("Which Houses camp here, and how the camp is laid out.", "The books show one camp from a hill and ride through another without naming it. The rest are like those two here.", None),
    ],
    "siege-south-west": [
        ("Which Houses camp here, and how the camp is laid out.", "The books show one camp from a hill and ride through another without naming it. The rest are like those two here.", None),
    ],
    "jehannah-road-camp": [
        ("How many tents there are, and where each people has its own.", "The book has a huge gathering in several camps, with the food wagons in the middle. We show some of the tents.", None),
    ],
    "sword-arm-camp": [
        ("How many tents there are, where each people has its own, and how high the hill is.", "The book gives the arm, the stream, the hill on the western side and a city's worth of people. We show some of the tents.", None),
    ],
    "malden-camp": [
        ("How many tents there are, where the lanes run, and which side of the town Sevanna's tent is on.", "The books give the number of people and how far the tents reach. They mention crooked muddy streets and draw none of them. We show some tens of thousands of tents.", None),
    ],
    "malden-windmills": [
        ("How high the ridges and the arches are, what the mills do, and how many of them are on the nearer ridge.", "The books give four mills on the ridge where the aqueduct can be opened, some more on the one before it, and a lake five miles from the town. We have the mills pumping from wells.", None),
    ],
    "rebel-siege-camp": [
        ("Where each tent, walkway and wagon is, how far the camp reaches, and how many tents the army has.", "The books tell of tents of every kind round the Hall's pavilion, of each Ajah keeping together, and of horses and wagons in rings about them. They draw no plan.", None),
        ("That those who follow the army live only to the east of it, and that the sisters' tents are of many colors to the end.", "One chapter puts the followers on the eastern side and another all round the army. One has tents of every kind, and a later one calls them white. We chose the first of each.", None),
    ],
    "rebel-snow-camp": [
        ("How many tents, wagons and shelters there are, and where each one is.", "The books give thirty thousand soldiers and forty or fifty paces between them and the sisters. We show some of the shelters, for there would be thousands.", None),
    ],
    "rebel-lake": [
        ("How long and wide the lake is.", "The book calls it roughly oval and has trees about a mile off.", None),
        ("That it is open water before the great snow and after it.", "The book sees it only under ice.", None),
    ],
    "salidar-camp": [
        ("The number of clearings and where they lie, and that eight men share a fire. We show a few thousand of the soldiers, and there were more.", "The books speak of several camps in the woods, and put most of the men north of the village.", None),
    ],
    "show-sienda": [
        ("How the wagons and cages stand, and how many there are of each.", "The book tells of wagons and cages in a clearing, and of two poles with a rope between them.", None),
    ],
    "show-samara": [
        ("The round of the canvas, and where each act and wagon is behind it. The names of the other two menageries, and what they have to show, we leave out.", "The book puts the boar-horses by the way in and the archer's lane by the north wall, and gives no plan.", None),
    ],
    "show-ebou-dar": [
        ("The side streets, and which wagon is where, apart from a few.", "The book describes the banner, the main street and Luca's own wagon.", None),
    ],
    "show-jurador": [
        ("That the show has the same plan as outside Ebou Dar.", "The book tells of the same main street, and has the cages and horselines by the wall again.", None),
    ],
    "show-runnien-crossing": [
        ("That the show has the same plan as outside Ebou Dar.", "The book says only that each wagon had its place.", None),
    ],
    "show-maderin": [
        ("That the show has the same plan as outside Ebou Dar.", "The book has no more than the wall, the banner and the people who wait.", None),
    ],
    "field-of-merrilor": [
        ("How far apart its hill, its rock, its ford and its ruins are, to the last few hundred paces, and the shape of each.", "The books say on which side of each other they lie, and roughly how high they are. The outlines are ours.", None),
    ],
    "dumais-wells": [
        ("Which trees grow in the copse, how the wells lie among them, and the heights of the hills round about.", "The books give three wells with low stone copings in a small copse, and ridges that are long and low.", None),
    ],
    "tremonsien-statue": [
        ("How far the digging has come when the story opens. The pit is as deep and as wide as the book has it some months later.", "The books never say when the digging began. We take it to be under way already, because so large a thing takes long to uncover.", None),
    ],
    "tar-valon": [
        ("The lanes between the avenues, every ordinary house, and the yards behind them. Lanes follow the shore and houses stand in rows.",
         "The books give broad avenues, crowded side streets and buildings in the shapes of waves and birds, but not where the houses are.", None),
    ],
    "caemlyn": [
        ("The exact line of the walls, every side street and house, the hills' exact heights, and where each gate stands. Gates are where this map's roads arrive.",
         "The sources give a great circle of wall, five gates, boulevards that all lead to the Inner City, a New City whose streets run every which way, and an Inner City on the hills in the middle whose streets curve with the land and wind in on the Palace.", None),
        ("The large walled gardens, yards and orchards behind the houses, the parks of the New City, and the green belt inside the wall.",
         "The sources give a wall of more than 24 miles round 300,000 people, which is more land than their houses would fill, and call the city crowded all the same. So the streets are built up, and the spare ground lies behind the houses and along the wall.", None),
        ("The course of the main street from the New City to the Palace, and the open slope that keeps it in view from the garden wall.",
         "Rand, on the garden wall, sees the procession round a last curve and go in at the Palace gate. The books say that the Inner City was laid out for such views, and that what stands in them is low.", None),
    ],
    "cairhien-city": [
        ("The width of the streets and blocks, and how the Sun Palace steps up to its middle. The city is drawn on level ground.",
         "The sources give a square wall, a strict grid and a palace where the two main avenues cross. The terraced hills are still to come.", None),
    ],
    "ebou-dar": [
        ("The course of the canals and streets, and the outline of the Rahad.",
         "The sources give the walls and gates, Mol Hara with the Tarasin Palace, the docks and the Rahad across the river.", None),
    ],
    "tanchico": [
        ("The line of the wall, its gates, the streets and where each tower stands. The three peninsulas are still missing.",
         "The sources give a wall on the land side and one great circle on each peninsula. The coast here is not yet detailed enough to show them.", None),
    ],
}
# How large the great cities are, and for how many people: world/cities.json, which the towns on the map read too.
SIZES = {}
for _id, _c in json.loads((Path(__file__).parents[2] / "world/cities.json").read_text()).items():
    if _c["basis"] != "told":
        SIZES[_id] = {"what": f"The size of the city, drawn for about {_c['people']:,} people.", "basis": _c["basis"], "src": _c.get("src", []),
                      "why": _c.get("why", "We know of no passage that says how large it is. This is a guess from the size of its country and of the cities whose people are on record.")}

# Houses run on along the roads outside some towns: research/countryside.json says what the books tell, and world/country.json how far.
OUTSIDE = {}
_root = Path(__file__).parents[2]
_runs = json.loads((_root / "world/country.json").read_text())["suburbs"]
for _o in json.loads((_root / "research/countryside.json").read_text())["outskirts"]:
    for _id in _o["near"]:
        if _runs.get(_id):
            _look = _o["looks"][0]
            _said = _look["what"][0].lower() + _look["what"][1:]
            OUTSIDE[_id] = {"what": "Where each house outside its gates stands, and how far they run on along the roads.", "basis": "guess", "src": [],
                            "why": f"The books tell only this much: {_said}" if _look["basis"] == "book" else f"The books don't describe it. We imagine {_said} {_look.get('why', '')}".strip()}
