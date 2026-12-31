"""Level 0 shape of the world, drawn by hand through the solved positions.

Points are [x, y] in book miles, or P(id, dx, dy) for "this far from a place", so
the drawing follows a place that is solved again. The books give few coastlines
and river courses. Whatever they don't give is a guess here, and is marked so.
"""


def P(i, dx=0.0, dy=0.0, *rest):
    return (i, dx, dy, *rest)


# ---- Hand moves -------------------------------------------------------------------------------
# Places whose own statements leave them loose, set where the drawn rivers and roads need them.
MOVE = {
    "falme": ([-2075, -640], "Jordan's 3,300 modern miles from Falme to the Spine puts it near x -2,020, west of Bandar Eban's meridian."),
    "atuans-mill": ([-1985, -640], "East of Falme on Toman Head."),
    "tanchico": ([-1995, -1080], "Within five miles of the open ocean."),
    "aringill": ([108.5, -728], "On the Andoran bank of the Erinin, facing Maerone."),
    "maerone": ([112.8, -729], "On the Cairhienin bank, facing Aringill, at the mouth of the Alguenya."),
    "katar": ([-1652, -425], "West of the Mountains of Mist, not inside them."),
    "jehannah": ([-1270, -985], "On the Boern, clear of Samara."),
    "weesin": ([-1351, -1446], "Towns of the Great North Road, spread in their stated order."),
    "so-tehar": ([-1343, -1422], "Great North Road order."),
    "alkindar": ([-1313, -1393], "Great North Road order, west bank of the Eldar."),
    "coramen": ([-1310, -1392], "Great North Road order, east bank of the Eldar, facing Alkindar."),
    "jurador": ([-1255, -1377], "Great North Road order, north-east of Coramen."),
    "runnien-crossing": ([-1200, -1362], "Great North Road order."),
    "maderin": ([-1140, -1342], "Great North Road order."),
    "malvide-narrows": ([-1050, -1292], "Great North Road order, entering the Damona Mountains."),
    "molvaine-gap": ([-985, -1235], "Great North Road order, leaving the Damona Mountains."),
    "cormaed": ([-1287, -1366], "On the Eldar between Salidar and Alkindar."),
    "so-eban": ([-1239, -1343], "East bank of the Eldar, just below Salidar."),
    "mosra": ([-1258, -1353], "East bank of the Eldar, below So Eban."),
    "londaren-cor": ([-1322, -1452], "North-east of Ebou Dar, near the Eldar."),
    "malden": ([-1125, -1235], "Between the Eldar and the Damona Mountains, in the north of Altara."),
    "brytan": ([-1165, -1290], "South-west of Malden, under 80 miles."),
    "so-habor": ([-1145, -1275], "Near Brytan."),
    "kins-farm": ([-1329, -1451], "A little north-east of Ebou Dar."),
    "remen": ([-868, -1098], "On the Manetherendrelle, on the road to Lugard."),
    "blinders-peak": ([-600, -905], "Peaks of Murandy, set apart from each other."),
    "favlend-mountain": ([-520, -950], "Peaks of Murandy, set apart from each other."),
    "mount-sardlen": ([-650, -960], "Peaks of Murandy, set apart from each other."),
    "danabar": ([-150, -758], "South of Caemlyn."), "damelien": ([-200, -748], "South of Caemlyn."),
    "forel-market": ([-186, -752], "South of Caemlyn."), "buryhill": ([-170, -748], "South of Caemlyn."),
    "black-tower": ([-183, -737.5], "Two leagues south of Caemlyn."),
    "harlon-bridge": ([-270, -870], "Nine days from Cullen's Crossing on back roads."),
    "stedding-taijing": ([830, -985], "In the southern Spine."), "stedding-kolomon": ([850, -1040], "Between Taijing and Daiting."),
    "stedding-daiting": ([868, -1100], "North of Shangtai."), "stedding-cantoine": ([770, -975], "West of Taijing, north of the Iralell."),
    "harad-dakar": ([200, 130], "Hardan's ruined capital, south of the upper Erinin."),
    "camron-caan": ([420, 640], "Shienaran forts near the Blightborder, strung along it."),
    "fal-sion": ([340, 645], "Shienaran forts near the Blightborder, strung along it."),
    "mos-shirare": ([650, 640], "Shienaran forts near the Blightborder, strung along it."),
    "barklan-tower": ([-520, 737], "Kandori border towers, strung along the Blightborder."),
    "farmay-tower": ([-440, 733], "Kandori border towers, strung along the Blightborder."),
    "rena-tower": ([-375, 728], "Kandori border towers, strung along the Blightborder."),
    "heeth-tower": ([-600, 741], "Kandori border towers, strung along the Blightborder."),
    "stedding-sanshen": ([925, 640], "North end of the Spine, apart from Qichen."),
    "niamh-passes": ([903, 302], "Source of the Erinin."),
    "tarwins-gap": ([781, 780], "Where the Spine meets the Mountains of Dhoom."),
    "stedding-tsofu": ([344, -340], "A day and a half's ride south-east of Cairhien."),
    "tsofu-waygate": ([343, -338], "Just outside the stedding."),
    "mayene": ([857, -1650], "Tip of its peninsula."),
    "abandoned-stedding-toman-head": ([-1960, -610], "On Toman Head."),
    "nassad": ([-1645, -1230], "In Tarabon, near the western border of Amadicia."),
    "bethal": ([-1290, -1070], "South of Ghealdan, north of the Eldar and 40 leagues from Abila."), "abila": ([-1285, -1230], "40 leagues south of Bethal."),
    "ebou-dar-waygate": ([-1340, -1452], "Near Ebou Dar, on land."), "illian-waygate": ([-529, -1552], "Near Illian, on land."),
    "katar-waygate": ([-1650, -428.5], "Just outside Katar."), "jurene": ([79.8, -480], "On the Cairhienin bank of the Erinin."),
    "chaendaer": ([1172, -757], "The mountain above Rhuidean."),
    "dorlan": ([-14, -6], "Between Tar Valon and Dragonmount."), "eldone-market": ([12, -10], "Near Tar Valon."),
}

# ---- Land -------------------------------------------------------------------------------------
B, F, T, I, E, G = "bandar-eban", "falme", "tanchico", "illian-city", "ebou-dar", "godan"
MAINLAND = [
    [-1960, 1330], [-2010, 1180], [-1985, 1010], [-1955, 850], [-1960, 500], [-1950, 180],               # Saldaea, World's End
    [-1935, 60], P(B, -8, 12), P(B, -5, 0), P(B, -9, -14), [-1955, -230], [-1920, -380], [-1890, -500],   # Arad Doman, Almoth Plain
    [-1915, -555], [-1980, -572], [-2050, -585], P(F, -12, 24), P(F, -2, 3), P(F, -2, -2), P(F, -12, -22), # Toman Head
    [-2040, -700], [-1960, -722], [-1890, -735], [-1875, -820], [-1915, -930], [-1985, -1020],            # Tarabon
    P(T, -6, 4), P(T, -8, -14), P(T, -3, -12), P(T, -2, -2), P(T, 3, -2), P(T, 6, -10), P(T, 14, -16),    # Tanchico Bay
    [-1950, -1130], [-1905, -1230], [-1865, -1330], [-1835, -1430], [-1815, -1520],                       # Shadow Coast
    [-1850, -1590], [-1905, -1665], [-1945, -1725], [-1915, -1730], [-1830, -1655], [-1755, -1600],       # Windbiter's Finger
    [-1650, -1580], [-1550, -1560], [-1450, -1535], [-1390, -1500], P(E, -14, -8), P(E, -1, -2), P(E, 3, -2), P(E, 24, -16),
    [-1270, -1530], [-1130, -1555], [-1000, -1555], P("arran-head", 3, -9), P("arran-head", 14, 4),       # Altara
    [-880, -1450], [-845, -1385], [-765, -1355], [-690, -1370], [-625, -1435], [-575, -1520],             # Kabal Deep
    P(I, -7, 6), P(I, -2, -4), P(I, 8, -12), [-400, -1570], [-250, -1555], [-100, -1565], [50, -1565], [170, -1570],
    [240, -1595], [305, -1622], [375, -1600], [470, -1565], [570, -1555], P(G, -30, -20), P(G, 3, -2),    # Fingers of the Dragon, Bay of Remara
    [682, -1475], [715, -1450], [760, -1455], [790, -1490], [812, -1550], [832, -1610],
    P("mayene", -6, -6), P("mayene", 1, -8), P("mayene", 9, -2), [882, -1590], [905, -1520], [960, -1500],  # Mayene, Drowned Lands
    [1030, -1600], [1200, -1690], [1400, -1720], [1640, -1735], [1845, -1735],                             # Termool
    P("sharan-port-1", -14, -5), P("sharan-port-2", -14, -5), P("sharan-port-3", -14, -5), P("sharan-port-4", -14, -5), P("sharan-port-5", -10, -14),
    [3050, -3840], [3325, -3540], [3535, -2755], [3700, -2250], [3805, -1785], [3745, -1250], [3727, -730], [3780, -300],
    [3795, 105], [3662, 580], [3690, 900], [3600, 1230], [2800, 1340], [1900, 1385], [900, 1395], [200, 1430], [-700, 1395], [-1500, 1375],
]
# name: (centre, east-west radius, north-south radius, tilt in degrees, basis)
ISLANDS = {
    "tremalking": (P("tremalking"), 95, 60, 20), "qaim": (P("qaim"), 75, 45, -15), "cindaking": (P("cindaking"), 70, 48, 10),
    "aile-dashar-1": (P("aile-dashar"), 38, 22, 30), "aile-dashar-2": (P("aile-dashar", -62, 44), 24, 15, -10), "aile-dashar-3": (P("aile-dashar", 55, -40), 20, 14, 0),
    "aile-somera-1": (P("aile-somera"), 42, 24, 80), "aile-somera-2": (P("aile-somera", 22, 74), 26, 15, 60), "aile-somera-3": (P("aile-somera", -18, -72), 24, 16, 90),
    "aile-jafar-1": (P("aile-jafar"), 36, 22, 60), "aile-jafar-2": (P("aile-jafar", 34, 52), 20, 13, 20), "aile-jafar-3": (P("aile-jafar", -20, -60), 26, 15, 75),
    "dhoom-isle-1": ([-2050, 985], 24, 12, 0), "dhoom-isle-2": ([-2110, 1000], 17, 9, 10), "dhoom-isle-3": ([-2175, 992], 11, 7, -10),
    "finger-rock-1": ([-1965, -1755], 8, 4, 55), "finger-rock-2": ([-1985, -1782], 6, 3, 50), "finger-rock-3": ([-2008, -1806], 4, 2.5, 50),
    "shadow-coast-isle-1": ([-1850, -1500], 6, 3, 70), "shadow-coast-isle-2": ([-1868, -1440], 5, 3, 80), "shadow-coast-isle-3": ([-1690, -1612], 7, 3, 10),
}
# Regions of the research whose outline is itself a coast.
LAND_FROM = ["seanchan-north", "seanchan-south", "land-of-the-madmen"]
ICE = {"northern-ice-cap": (1500, 2435), "southern-ice-cap": (-8520, -6890)}

# ---- Mountains and hills: x, y, peak feet, half width in miles ----------------------------------
RANGES = {
    "spine-of-the-world": [[916, 770, 14000, 55], [907, 640, 19000, 85], [907, 290, 23000, 100], [889, -338, 25000, 100], [935, -799, 24000, 100],
                           [870, -1000, 19000, 75], [888, -1141, 15000, 60], [870, -1290, 7000, 40]],
    "mountains-of-mist": [[-1590, -20, 6000, 40], [-1583, -144, 13000, 65], [-1547, -491, 16000, 70], [-1500, -728, 16000, 70], [-1530, -950, 14000, 65], [-1558, -1145, 7000, 45]],
    "mountains-of-dhoom": [[-1960, 985, 8000, 40], [-1110, 955, 14000, 60], [-421, 960, 15000, 60], [158, 929, 16000, 60], [591, 850, 15000, 50], [781, 812, 14000, 40],
                           [1034, 790, 14000, 55], [1956, 790, 14000, 60], [2790, 780, 14000, 60], [3595, 760, 10000, 50]],
    "banikhan-mountains": [[-1845, 780, 5000, 30], [-1810, 501, 8000, 40], [-1800, 201, 5000, 30]],
    "kinslayers-dagger": [[850, -25, 14000, 60], [657, -37, 13000, 55], [408, -70, 12000, 50], [190, -44, 5000, 30]],
    "black-hills": [[-390, 45, 1800, 80], [-504, 143, 2600, 100], [-747, 325, 2000, 85]],
    "damona-mountains": [[-960, -1070, 4000, 25], [-985, -1190, 8000, 42], [-1040, -1290, 8500, 45], [-985, -1390, 5000, 30]],
    "venir-mountains": [[-900, -1290, 4500, 20], [-895, -1390, 4500, 18]],
    "nemarellin-mountains": [[-690, -1235, 4500, 18], [-590, -1270, 4500, 18]],
    "doirlon-hills": [[-470, -1330, 1200, 22], [-410, -1410, 1000, 20]],
    "cumbar-hills": [[-790, -1155, 1500, 16], [-690, -1160, 1500, 16]],
    "chishen-mountains": [[-15, -805, 3500, 14], [30, -845, 5000, 18], [65, -905, 3500, 14]],
    "hills-of-absher": [[-1255, -555, 1200, 40], [-1097, -620, 1500, 45], [-900, -670, 1000, 40]],
    "sand-hills": [[-1440, -690, 900, 9], [-1443, -775, 900, 9]],
    "rhannon-hills": [[-1335, -1458.5, 600, 2.5], [-1323, -1457, 700, 3]],
    "toman-head-north-mountains": [[-1945, -590, 3000, 10], [-2055, -605, 3500, 10]],
    "arafel-western-mountains": [[-350, 690, 6000, 25], [-343, 594, 8000, 30], [-345, 500, 5000, 25]],
    "kandor-mountains": [[-640, 680, 5000, 30], [-524, 598, 8000, 32], [-430, 610, 5500, 28]],
    "shadow-coast-hills": [[-1770, -1500, 3500, 25], [-1610, -1510, 4500, 30], [-1480, -1490, 3000, 22]],
    "mountains-of-dhoom-seanchan": [P("nodes:mountains-of-dhoom-seanchan", 12000, 55)],
    "sharan-western-mountains": [P("nodes:sharan-western-mountains", 21000, 90)],
    "aldael-mountains": [[-12760, 60, 9000, 45], [-12800, -500, 13000, 50], [-12890, -1150, 11000, 45]],
    "seanchan-middle-peninsula": [[-13350, 500, 10000, 60], [-13370, -300, 13000, 60], [-13400, -1300, 10000, 50]],
    "seanchan-western-peninsula": [[-14000, 450, 10000, 65], [-14030, -700, 14000, 70], [-14080, -2100, 11000, 55]],
    "ijaz-mountains": [[-14600, -4100, 14000, 110], [-13300, -4300, 21000, 120], [-12100, -4500, 17000, 110]],
}
RANGE_NOTES = {  # ranges the research doesn't name
    "arafel-western-mountains": "Arafel is said to be mountainous toward Kandor at the Firchon Pass. The course is a guess.",
    "kandor-mountains": "Kandor is hill and mountain country in the middle and north. The course is a guess.",
    "shadow-coast-hills": "Tall dark hills and mountains stand inland of the Shadow Coast. The course is a guess.",
    "seanchan-middle-peninsula": "Northern Seanchan has three mountainous peninsulas. The courses are guesses.",
    "seanchan-western-peninsula": "Northern Seanchan has three mountainous peninsulas. The courses are guesses.",
}
PEAKS = {  # feet, radius in miles
    "dragonmount": (30000, 9), "shayol-ghul": (9000, 9), "chaendaer": (6000, 7), "blinders-peak": (3500, 7), "favlend-mountain": (3500, 7), "mount-sardlen": (3500, 7),
}
VOLCANOES = [[-700, -5050, 9000, 22], [150, -5000, 11000, 25], [800, -5350, 10000, 24], [-250, -5650, 13000, 28], [500, -5950, 9000, 22], [-650, -5900, 8000, 20]]
PASSES = {  # feet, radius
    "jangai-pass": (9000, 14), "niamh-passes": (12000, 9), "tarwins-gap": (2500, 14), "firchon-pass": (3500, 8), "malvide-narrows": (2500, 6), "molvaine-gap": (2500, 6),
}

# ---- Water: x, y, width in miles ---------------------------------------------------------------
# The Erinin splits round the island of Tar Valon.
RIVERS = {
    "river-erinin": (None, [P("niamh-passes", -22, -14, .02), [700, 330, .06], [484, 352, .1], P("field-of-merrilor", -4, -6, .2), [56, 146, .35], [6, 30, .5], [1.2, 6.5, .6],
                            [2.0, 3, .35], [2.0, -3, .35], [1.0, -6.5, .6], [32, -107, .7], [73, -450, .8], [109, -650, .8], [110.5, -728, .9], [100, -900, 1.1], [150, -1130, 1.2],
                            [240, -1310, 1.3], P("tear-city", -1.5, 0, 1.4), [303, -1545, 1.4], [305, -1624, 1.2]]),
    "river-erinin-west-channel": ("river-erinin", [[1.2, 6.5, .35], [-1.4, 3, .35], [-1.4, -3, .35], [1.0, -6.5, .35]]),
    "fingers-of-dragon-west": (None, [[303, -1545, .6], [270, -1570, .5], [240, -1598, .5]]),
    "fingers-of-dragon-east": (None, [[303, -1545, .6], [345, -1575, .5], [376, -1603, .5]]),
    "river-mora": ("river-erinin", [[320, 760, .04], P("medo", -.6, 0, .12), P("field-of-merrilor", -4, -6, .15)]),
    "river-luan": ("river-erinin", [[-422, 45, .03], [-202, -55, .08], [32, -107, .15]]),
    "river-alguenya": ("river-erinin", [[150, -75, .03], [235, -150, .1], [290, -250, .2], P("cairhien-city", -1.2, 0, .3), [255, -500, .4], [110.5, -728, .5]]),
    "river-gaelin": ("river-alguenya", [[845, -235, .03], [606, -212, .08], [403, -231, .12], [290, -250, .15]]),
    "river-iralell": ("river-erinin", [[815, -1025, .03], [600, -1060, .1], [350, -1120, .15], [150, -1130, .2]]),
    "river-manetherendrelle": (None, [[-1512, -700, .02], [-1440, -790, .05], [-1390, -812, .06], [-1192, -789, .12], [-1000, -870, .2], [-847, -922, .3], P("remen", 1, 1, .6),
                                      [-815, -1185, .7], [-700, -1300, .8], [-600, -1370, 1], [-550, -1490, 1.1], P("illian-city", -1.5, 0, 1.2), P("illian-city", -3, -8, 1.2)]),
    "river-arinelle": ("river-manetherendrelle", [[-1000, 930, .02], P("maradon", 1, 4, .12), P("maradon", -4, -3, .12), [-1230, 250, .2], [-1290, -200, .25], [-1272, -430, .3], P("shadar-logoth", .8, 1, .3), P("shadar-logoth", 1.3, 0, .3),
                                                  P("river-kings", 0, -1, .35), [-1080, -545, .35], P("tower-of-ghenjei", 0, -1, .4), P("whitebridge", -.4, 0, .45), [-847, -922, .5]]),
    "river-taren": ("river-manetherendrelle", [[-1505, -655, .03], P("taren-ferry", 0, .5, .1), [-1283, -708, .1], [-1192, -789, .12]]),
    "river-haevin": ("river-arinelle", [[-940, -102, .02], [-998, -352, .08], [-1080, -545, .1]]),
    "winespring-water": ("river-taren", [P("emonds-field", -.2, .1, .004), [-1378, -724, .01], [-1260, -745, .02], [-1236, -749.9, .02]]),
    "river-cary": ("river-manetherendrelle", [[-330, -800, .02], [-500, -855, .06], [-700, -890, .1], [-847, -922, .12]]),
    "river-storn": ("river-manetherendrelle", [[-420, -880, .02], [-600, -1010, .06], P("lugard", 1, .5, .08), [-815, -1185, .12]]),
    "river-reisendrelle": ("river-storn", [[-540, -1100, .02], [-650, -1125, .05], P("lugard", 1, .5, .07)]),
    "river-boern": ("river-eldar", [[-1475, -905, .02], P("jehannah", 0, -.5, .06), [-1160, -1065, .1], P("boannda", 0, -.5, .12)]),
    "river-eldar": (None, [[-1500, -1085, .02], [-1340, -1085, .08], P("samara", 0, -.6, .15), P("boannda", 0, -.5, .2), [-1130, -1230, .3], P("salidar", -1, 0, .3), P("so-eban", -.8, 0, .35),
                          P("mosra", -.8, 0, .35), P("cormaed", -.8, 0, .4), P("alkindar", 1.5, .5, .4), P("londaren-cor", -2, 2, .5), P("ebou-dar", .8, 0, .7), P("ebou-dar", 1.5, -4, .8)]),
    "river-dhagon": (None, [[-1610, -135, .02], [-1750, -100, .08], P("bandar-eban", 2, 0, .2), P("bandar-eban", -7, -1, .25)]),
    "river-andahar": (None, [[-1565, -985, .02], [-1750, -1050, .08], [-1900, -1060, .15], P("tanchico", 1.5, 0, .25), P("tanchico", 1, -4, .3)]),
    "river-sharia": (None, [[-1445, -1455, .02], [-1600, -1445, .08], [-1750, -1470, .12], [-1828, -1478, .15]]),
}
LAKES = {"lake-somal": (P("katar", -18, 12), 9, 6, 30)}
THOUSAND_LAKES = (P("seven-towers", -18, 32), 42, 16)     # centre, spread, how many
UNKNOWN_RIVERS = ["river-antaeo"]

# ---- Cliffs: low side on the right of travel -----------------------------------------------------
CLIFFS = {
    "worlds-end": (600, [[-1950, 840], [-1953, 500], [-1944, 190]]),
    "garens-wall": (700, [[-1080, -915], [-1015, -985], [-985, -1075]]),
    "cliffs-of-dawn": (400, [P("sharan-trade-town-6", -8, -30), P("sharan-trade-town-6", -8, 0), P("sharan-trade-town-5", -8, 0), P("sharan-trade-town-4", -8, 0),
                             P("sharan-trade-town-3", -8, 0), P("sharan-trade-town-2", -8, 0), P("sharan-trade-town-1", -8, 0), [1925, 700]]),
}
CLIFF_FLIP = {"cliffs-of-dawn"}  # drawn south to north for reading, reversed on output so the Waste is the low side
RIFT = ([[1800, -330], [1865, -740], [1805, -1140], [1790, -1680]], 38, 10000)       # middle line, half width, depth in feet

# ---- Roads ------------------------------------------------------------------------------------
ROADS = {  # through: extra bends only. Everything else follows the research path.
    "great-north-road": ["ebou-dar", "weesin", "so-tehar", "alkindar", "coramen", "jurador", "runnien-crossing", "maderin", "malvide-narrows", "molvaine-gap", "remen", "lugard"],
    "gold-road": ["illian-city", [-400, -1300], "far-madding"],
    "illian-tear-road": ["illian-city", [-400, -1510], [-150, -1500], [100, -1490], "tear-city"],
    "maerone-tear-road": ["maerone", [125, -900], [185, -1110], [280, -1300], "tear-city"],
    "kremer-road": ["maradon", [-1200, 660], [-1400, 640], [-1640, 560], "kayacun"],
    "jangai-road": ["cairhien-city", "eianrod", "selean", "jangai-pass", "taien"],
    "causeway-of-northern-star": ["illian-city", P("illian-city", 1, 10)],
    "maredo-causeway": ["illian-city", P("illian-city", 9, 5)],
    "quarry-road": ["emonds-field", P("emonds-field", -20, -3), [-1436, -735]],
    "silver-road": ["lugard", [-690, -1200], [-560, -1380], "illian-city"],
}

# ---- Countries and other named areas --------------------------------------------------------------
REGIONS = {
    "arad-doman": [[-1990, 120], [-1660, 110], [-1625, -150], [-1600, -380], [-1700, -405], [-1960, -400]],
    "almoth-plain": [[-1960, -420], [-1690, -415], [-1625, -520], [-1590, -780], [-1720, -800], [-1880, -790], [-1885, -540]],
    "toman-head": [[-1890, -540], [-2110, -560], [-2110, -730], [-1880, -740]],
    "tarabon": [[-1890, -815], [-1590, -800], [-1575, -950], [-1600, -1150], [-1650, -1330], [-1900, -1330], [-2030, -1100], [-1990, -1000]],
    "amadicia": [[-1560, -1165], [-1400, -1095], [-1216, -1066], [-1085, -1135], [-1133, -1230], [-1232, -1334], [-1287, -1368], [-1330, -1410], [-1450, -1440], [-1640, -1435], [-1640, -1310]],
    "ghealdan": [[-1510, -850], [-1320, -865], [-1080, -915], [-1000, -1060], [-1077, -1124], [-1216, -1058], [-1400, -1082], [-1545, -1130], [-1535, -950]],
    "altara": [[-995, -1065], [-875, -1105], [-822, -1185], [-880, -1290], [-885, -1440], [-905, -1545], [-1280, -1540], [-1440, -1540], [-1400, -1450], [-1332, -1410], [-1285, -1365], [-1230, -1335], [-1131, -1230], [-1077, -1128]],
    "murandy": [[-847, -925], [-600, -895], [-420, -880], [-400, -1000], [-480, -1150], [-690, -1210], [-818, -1180], [-866, -1100]],
    "illian": [[-815, -1190], [-690, -1215], [-480, -1155], [-400, -1250], [-385, -1585], [-530, -1610], [-650, -1400], [-770, -1340], [-860, -1390], [-880, -1290]],
    "plains-of-maredo": [[-395, -1000], [-150, -960], [95, -950], [148, -1130], [235, -1310], [290, -1480], [150, -1590], [-380, -1590], [-395, -1250], [-475, -1152]],
    "haddon-mirk": [[185, -1140], [350, -1135], [600, -1075], [800, -1040], [830, -1270], [620, -1385], [420, -1400], [272, -1385]],
    "tear": [[270, -1390], [420, -1405], [620, -1390], [840, -1280], [820, -1420], [700, -1440], [665, -1530], [310, -1640], [150, -1590], [290, -1480]],
    "drowned-lands": [[810, -1290], [930, -1240], [1000, -1400], [985, -1510], [900, -1510], [800, -1480], [765, -1440]],
    "fingers-of-dragon": [[292, -1500], [330, -1510], [395, -1600], [305, -1635], [225, -1598]],
    "shadow-coast": [[-1870, -1345], [-1660, -1340], [-1645, -1440], [-1455, -1445], [-1450, -1550], [-1740, -1615], [-1835, -1560]],
    "windbiters-finger": [[-1800, -1540], [-1740, -1610], [-1900, -1745], [-2020, -1820], [-1960, -1700]],
    "hardan": [[60, 165], [470, 335], [560, 60], [200, 10], [30, 25]],
    "malkier": [[270, 700], [690, 700], [700, 800], [560, 850], [290, 890]],
    "plain-of-lances": [[-1010, 735], [-800, 735], [-770, 480], [-980, 470]],
    "proska-flats": [[-1330, 755], [-1130, 740], [-1140, 675], [-1330, 670]],
    "braem-wood": [[-90, -490], [10, -500], [20, -620], [-70, -640], [-105, -560]],
    "forest-of-shadows": [[-1400, -835], [-1190, -805], [-1010, -880], [-1080, -912], [-1320, -862]],
    "paerish-swar": [[-1690, -430], [-1615, -440], [-1605, -600], [-1665, -590]],
    "dhallin-forest": [[-1290, -880], [-1140, -905], [-1130, -960], [-1230, -950]],
    "waterwood": [[-1390, -712], [-1330, -712], [-1320, -750], [-1380, -752]],
    "westwood": [[-1430, -705], [-1407, -708], [-1408, -755], [-1428, -752]],
    "mire": [[-1290, -725], [-1245, -738], [-1240, -765], [-1285, -770]],
    "blasted-lands": [[-250, 1010], [150, 985], [620, 920], [760, 1050], [600, 1300], [100, 1370], [-300, 1280]],
    "lesser-blight": [[-14356, 843], [-12659, 737], [-12690, 520], [-14330, 600]],
    "kabal-deep": [[-895, -1530], [-880, -1450], [-845, -1390], [-765, -1360], [-690, -1375], [-630, -1435], [-565, -1550], [-700, -1580]],
    "bay-of-remara": [[668, -1510], [715, -1460], [770, -1465], [810, -1560], [840, -1645], [700, -1640]],
    "tanchico-bay": [P("tanchico", -8, -14), P("tanchico", -2, -3), P("tanchico", 4, -4), P("tanchico", 13, -17), P("tanchico", 2, -24)],
    "sea-of-storms": [[-1900, -1800], [-1400, -1620], [-900, -1620], [0, -1650], [800, -1750], [1800, -1800], [2200, -2700], [2800, -3900], [2000, -4500], [-1000, -4500], [-2300, -3000]],
    "aryth-ocean": [[-2150, 800], [-2050, 0], [-2150, -600], [-2050, -1300], [-2100, -1900], [-2500, -4500], [-10600, -4500], [-11300, -2500], [-11400, 300], [-10500, 1300], [-4200, 1300], [-4200, 760]],
    "morenal-ocean": [[3900, 1000], [3900, -3000], [3500, -4500], [4900, -5500], [4900, 1000]],
    "almoth-plain-label": None,
}
REGIONS.pop("almoth-plain-label")
LABEL_ONLY = {"isles-of-the-dead": [-6000, -1500], "westlands": [-450, -400], "seanchan": [-13500, -3300], "sea-folk-islands": [-2350, -900]}
# Not on the map: later than the start of the series, or a name nobody can place.
LEFT_OUT = {
    "tsodrelle-aman": "Fills after the series begins.",
    "fields-of-peace": "Seanchan name with no known position.", "kaensada-hills": "Seanchan name with no known position.", "salas-plains": "Seanchan name with no known position.",
    "sea-of-l-heye": "Seanchan name with no known position.", "sen-tjore": "Seanchan name with no known position.", "sleeping-bay": "Seanchan name with no known position.",
    "emerald-cliffs": "Seanchan name with no known position.",
}

# ---- What covers the ground. Later entries win. ----------------------------------------------------
GROUND = [  # name, biome, trees, edge, ring or region id
    ("sea-folk", "Jungle", .7, 10, [[-2750, 400], [-2150, 400], [-2150, -1480], [-1880, -1560], [-1880, -1800], [-2750, -1800]]),
    ("north-of-dhoom", "BlastedLands", 0, 40, [[-2100, 960], [-1110, 965], [158, 945], [781, 830], [1956, 800], [3700, 780], [3800, 1500], [-2100, 1500]]),
    ("great-blight", "Blight", .6, 12, [[-2050, 850], [-1080, 748], [-600, 752], [-60, 720], [561, 672], [905, 705], [1930, 712], [2790, 655], [3750, 610], [3750, 800], [1956, 800], [781, 830], [158, 945], [-1110, 965], [-2050, 980]]),
    ("blasted-lands", "BlastedLands", 0, 40, "blasted-lands"),
    ("saldaean-north", "Steppe", .1, 50, [[-1990, 845], [-800, 750], [-780, 420], [-1300, 420], [-1990, 520]]),
    ("saldaean-south", "Forest", .5, 50, [[-1990, 520], [-1300, 420], [-900, 420], [-1000, 200], [-1990, 160]]),
    ("borderland-woods", "Conifer", .55, 40, [[-800, 750], [905, 700], [905, 320], [480, 370], [200, 420], [-300, 420], [-800, 420]]),
    ("arafel-plains", "Grassland", .15, 40, [[-280, 700], [230, 670], [200, 350], [-240, 340]]),
    ("western-kandor", "Steppe", .1, 40, "plain-of-lances"),
    ("shienar-west", "Farmland", .2, 30, [[250, 560], [450, 560], [430, 400], [230, 380]]),
    ("black-hills", "Forest", .6, 40, [[-820, 420], [-600, 300], [-280, 110], [-290, -30], [-520, 20], [-860, 220]]),
    ("hardan", "Forest", .4, 40, "hardan"),
    ("tar-valon-lands", "Farmland", .15, 15, [[-60, 60], [70, 70], [80, -80], [-60, -80]]),
    ("cairhien-farms", "Farmland", .12, 40, [[90, -130], [520, -130], [560, -420], [300, -620], [90, -700]]),
    ("eastern-cairhien", "Grassland", .15, 40, [[520, -130], [800, -130], [800, -700], [300, -720], [560, -420]]),
    ("andor-farms", "Farmland", .15, 50, [[-800, -640], [-560, -650], [-60, -640], [90, -600], [95, -760], [-150, -880], [-560, -840], [-800, -830]]),
    ("andor-west", "Grassland", .3, 40, [[-1430, -500], [-820, -600], [-820, -850], [-1430, -640]]),
    ("two-rivers", "Forest", .45, 10, "two-rivers"), ("waterwood", "Forest", .8, 4, "waterwood"), ("westwood", "Forest", .8, 3, "westwood"), ("mire", "Swamp", .15, 5, "mire"),
    ("two-rivers-farms", "Farmland", .15, 4, [[-1409, -698], [-1384, -698], [-1384, -770], [-1408, -768]]),
    ("braem-wood", "Forest", .8, 12, "braem-wood"),
    ("domani-east", "Forest", .6, 30, [[-1760, 110], [-1650, 110], [-1625, -150], [-1610, -380], [-1720, -380]]),
    ("domani-coast", "Farmland", .15, 30, [[-1980, 60], [-1790, 60], [-1780, -300], [-1970, -300]]),
    ("paerish-swar", "Forest", .9, 15, "paerish-swar"), ("toman-head", "Forest", .55, 10, "toman-head"),
    ("taraboner-plain", "Steppe", .08, 40, [[-1880, -830], [-1660, -820], [-1660, -1300], [-1880, -1300]]),
    ("tanchico-lands", "Farmland", .15, 25, [[-2010, -1000], [-1880, -1000], [-1880, -1120], [-1960, -1130]]),
    ("amadician-farms", "Farmland", .15, 30, [[-1560, -1200], [-1150, -1150], [-1260, -1340], [-1560, -1400]]),
    ("ghealdan-woods", "Forest", .55, 30, "ghealdan"), ("forest-of-shadows", "Forest", .9, 15, "forest-of-shadows"), ("dhallin-forest", "Forest", .85, 12, "dhallin-forest"),
    ("shadow-coast", "Forest", .6, 25, "shadow-coast"),
    ("altaran-coast", "Farmland", .15, 30, [[-1440, -1540], [-1380, -1440], [-1310, -1395], [-1150, -1380], [-1050, -1540]]),
    ("altaran-east", "Grassland", .35, 30, [[-1150, -1380], [-1080, -1140], [-890, -1110], [-900, -1540], [-1050, -1540]]),
    ("murandian-hills", "Grassland", .2, 30, "murandy"),
    ("illian-west", "Forest", .45, 25, [[-880, -1290], [-700, -1220], [-480, -1160], [-420, -1300], [-600, -1360], [-860, -1370]]),
    ("illian-marsh", "Swamp", .1, 25, [[-560, -1480], [-430, -1460], [-250, -1500], [-250, -1580], [-560, -1600]]),
    ("maredo", "Grassland", .05, 40, [[-395, -1000], [90, -950], [230, -1310], [270, -1480], [-380, -1470], [-395, -1250]]),
    ("haddon-mirk", "Forest", .95, 20, "haddon-mirk"),
    ("tairen-farms", "Farmland", .12, 25, "tear"), ("fingers-of-dragon", "Swamp", .3, 8, "fingers-of-dragon"), ("drowned-lands", "Drowned", .5, 15, "drowned-lands"),
    ("mayene-peninsula", "Farmland", .3, 10, [[815, -1500], [905, -1520], [885, -1670], [840, -1670]]),
    ("aiel-waste", "Desert", 0, 35, [[1000, 700], [1930, 712], [1940, 250], [1815, -300], [1840, -740], [1790, -1250], [1000, -1250], [985, -700], [975, 0]]),
    ("termool", "Desert", 0, 30, [[1000, -1250], [1790, -1250], [1780, -1740], [1010, -1600]]),
    ("sharan-north", "Steppe", .1, 80, [[1955, 700], [3800, 600], [3800, 100], [1955, 200]]),
    ("sharan-west", "Jungle", .7, 120, [[1960, 200], [2500, 100], [2700, -1500], [3000, -3850], [2550, -3450], [2250, -2850], [1850, -1800], [1920, -700], [1840, -300]]),
    ("sharan-terraces", "Farmland", .3, 120, [[2500, 100], [3820, 100], [3830, -1800], [3330, -3550], [2700, -3500], [2500, -1500]]),
    ("seanchan-far-north", "Conifer", .6, 120, [[-14500, 850], [-12500, 750], [-12500, -300], [-14500, -300]]),
    ("seanchan-north", "Forest", .6, 120, [[-14500, -300], [-12500, -300], [-12700, -1800], [-14200, -3200]]),
    ("lesser-blight", "Blight", .5, 30, "lesser-blight"),
    ("seanchan-reach", "Forest", .5, 150, [[-12500, 400], [-11500, 400], [-11500, -1500], [-12500, -1500]]),
    ("seanchan-court", "Farmland", .2, 150, [[-12500, -1000], [-11500, -1000], [-11350, -3100], [-13000, -3100]]),
    ("seanchan-equator", "Desert", 0, 200, [[-15900, -3400], [-13200, -3200], [-13000, -4000], [-15900, -4000]]),
    ("seanchan-plains", "Grassland", .15, 250, [[-16300, -4000], [-10850, -4000], [-11100, -5700], [-13300, -5700], [-15900, -5500]]),
    ("seanchan-south", "Conifer", .5, 200, [[-15900, -5500], [-13300, -5700], [-11150, -5600], [-13300, -6700], [-14600, -6300]]),
    ("mad-lands", "Steppe", .05, 200, [[-1300, -4900], [1300, -4700], [1450, -5700], [-1300, -5700]]),
    ("mad-lands-ash", "BlastedLands", 0, 150, [[-900, -5000], [1000, -4900], [900, -6050], [-900, -6000]]),
    ("southern-isles", "Jungle", .7, 10, [[-1400, -2000], [450, -2000], [450, -2300], [-1400, -2300]]),
]
UPLANDS = [
    ("waste-upland", 3500, 80, [[1010, 690], [1900, 690], [1900, 250], [1780, -350], [1750, -1000], [1060, -1050]]),
    ("borderland-upland", 1800, 120, [[-800, 700], [850, 640], [800, 380], [-300, 420], [-800, 480]]),
    ("shara-upland", 3000, 200, [[2050, 550], [3500, 480], [3500, -1500], [2400, -1500]]),
    ("seanchan-upland", 2500, 250, [[-15500, -3800], [-11600, -4100], [-11800, -5200], [-15200, -5300]]),
    ("andor-west-upland", 900, 60, [[-1420, -520], [-900, -620], [-900, -800], [-1420, -780]]),
]

# ---- Areas: every spot on the map belongs to the area of its nearest seed ----------------------------
AREAS = {
    "tar-valon": ("Tar Valon", [[0, 0], [-60, -10], [60, 60], [70, -90], [-50, 90]]),
    "two-rivers": ("The Two Rivers", [[-1400, -720], [-1380, -770], [-1300, -745], [-1430, -735], [-1400, -690]]),
    "andor-east": ("Eastern Andor", [[-180, -730], [-60, -560], [40, -680], [-350, -740], [-500, -740], [-150, -850], [-350, -620], [-330, -850], [40, -800]]),
    "andor-west": ("Western Andor", [[-810, -745], [-1000, -680], [-1200, -620], [-1360, -540], [-1290, -480], [-950, -570], [-1180, -700], [-680, -740], [-1000, -790], [-1500, -560], [-1530, -760], [-1550, -380]]),
    "caralain-black-hills": ("Caralain Grass and the Black Hills", [[-500, -280], [-800, -280], [-250, -300], [-500, 130], [-250, 40], [-750, 280], [-900, 60], [-1050, -150], [-150, -420], [-600, -470], [-200, 250], [-1100, 120], [-1450, 0], [-1450, -200]]),
    "saldaea": ("Saldaea", [[-1070, 700], [-1300, 600], [-1700, 550], [-1750, 750], [-1300, 300], [-1750, 300], [-1000, 450], [-1300, 700]]),
    "kandor-arafel": ("Kandor and Arafel", [[-520, 600], [-690, 620], [-650, 470], [-390, 470], [-70, 580], [-230, 600], [80, 540], [-100, 400], [60, 340], [-250, 690], [80, 670]]),
    "shienar": ("Shienar", [[380, 490], [530, 620], [330, 620], [700, 560], [830, 480], [700, 380], [300, 400], [820, 640], [300, 230], [480, 200]]),
    "blight": ("The Great Blight", [[240, 1170], [-1700, 1000], [-1100, 900], [-600, 900], [-100, 900], [300, 830], [560, 790], [850, 850], [1300, 900], [1900, 930], [2600, 900], [3400, 900], [-1000, 1200], [900, 1200], [2000, 1250], [3000, 1200]]),
    "arad-doman": ("Arad Doman", [[-1900, -80], [-1750, -100], [-1750, 60], [-1880, -300], [-1700, -280]]),
    "almoth-toman-head": ("Almoth Plain and Toman Head", [[-1780, -600], [-1950, -640], [-2060, -640], [-1660, -480], [-1680, -700], [-1840, -480]]),
    "tarabon": ("Tarabon", [[-1980, -1080], [-1800, -1000], [-1800, -1200], [-1650, -950], [-1650, -1150], [-1780, -870]]),
    "amadicia": ("Amadicia", [[-1460, -1300], [-1280, -1230], [-1550, -1250], [-1380, -1150], [-1540, -1380], [-1340, -1350], [-1750, -1420], [-1600, -1520], [-1900, -1680], [-1800, -1560]]),
    "ghealdan": ("Ghealdan", [[-1270, -985], [-1150, -940], [-1090, -1060], [-1400, -950], [-1400, -1050], [-1200, -870], [-1500, -1000]]),
    "altara": ("Altara", [[-1340, -1470], [-1230, -1410], [-1150, -1330], [-1100, -1470], [-1000, -1300], [-960, -1450], [-930, -1160], [-1030, -1180], [-1400, -1510]]),
    "murandy": ("Murandy", [[-760, -1100], [-600, -1000], [-520, -950], [-750, -980], [-500, -1080]]),
    "illian": ("Illian", [[-540, -1570], [-500, -1400], [-620, -1290], [-780, -1280], [-440, -1530], [-720, -1450]]),
    "cairhien": ("Cairhien", [[300, -280], [180, -180], [560, -280], [730, -270], [500, -80], [300, -520], [600, -550], [180, -450], [700, -100], [200, -700], [700, -720], [450, -900], [250, -1000]]),
    "tear-mayene": ("Tear, Mayene and the Plains of Maredo", [[310, -1480], [560, -1420], [660, -1500], [860, -1640], [500, -1200], [700, -1170], [300, -1200], [880, -1400], [-230, -1140], [-200, -1400], [50, -1200], [100, -1500], [0, -1050]]),
    "spine": ("The Spine of the World", [[905, 700], [905, 500], [905, 300], [905, 100], [890, -100], [890, -300], [915, -550], [935, -800], [880, -1000], [885, -1200]]),
    "aiel-waste": ("The Aiel Waste", [[1180, -750], [1200, -500], [1200, -200], [1200, 100], [1200, 450], [1500, 500], [1500, 0], [1500, -500], [1600, -1000], [1200, -1100], [1150, -1400], [1500, -1500], [1780, 400], [1650, -250]]),
    "shara": ("Shara", [[2070, 400], [2000, -100], [2070, -700], [2050, -1300], [2000, -1800], [2600, 200], [3300, 200], [2600, -800], [3400, -800], [2600, -1800], [3400, -1900], [2400, -2700], [3100, -2800], [2900, -3500]]),
    "seanchan-north": ("Northern Seanchan", [[-12900, 400], [-13500, 400], [-14200, 400], [-12800, -500], [-13400, -600], [-14000, -800], [-12950, -1300], [-13900, -1700], [-14000, -2700]]),
    "seanchan-south": ("Southern Seanchan", [[-12000, 0], [-12000, -900], [-11900, -1600], [-12100, -2500], [-13000, -3400], [-11600, -3600], [-11300, -4700], [-13000, -4700], [-14500, -4700], [-15900, -4600], [-15300, -5700], [-13400, -6000], [-11900, -5700], [-14700, -3700]]),
    "aryth-isles": ("The Sea Folk isles", [[-2592, 240], [-2560, -80], [-2550, -400], [-2520, -700], [-2500, -1000], [-2350, -1350], [-2052, -1900], [-2150, -1650], [-1700, -2080], [-1207, -2140], [-700, -2200], [-200, -2150], [290, -2110]]),
    "land-of-madmen": ("Land of the Madmen", [[-800, -5300], [0, -5100], [800, -5200], [900, -5900], [0, -6100], [-700, -5900]]),
}
LAST_AREA = ("open-seas-ice", "The open seas and the ice")
SEA_SEEDS = [[-2350, 700], [-2300, 0], [-2330, -700], [-3200, -400], [-2400, 1300], [-1600, -1950], [-700, -1800], [-300, -2700], [500, -1850], [800, -2300], [1400, -2100], [1900, -2700],
             [2500, -4200], [3600, -3900], [4200, -2500], [4300, -500], [4200, 700], [0, 1700], [2000, 1700], [-1500, 1700], [3800, 1700], [0, -4200], [1900, -5500], [-1700, -5500], [0, -7000],
             [-11000, 500], [-10900, -1500], [-10700, -3500], [-10400, -5000], [-11200, -6500], [-13500, -7000], [-16000, -6700], [-16900, -4500], [-16500, -3000], [-15000, -1500], [-15200, 300],
             [-13500, 1400], [-12000, 1200], [-12480, -900], [-2900, -1600], [-3000, 300]]

CULTURE = {  # region -> building kit
    "two-rivers": "two-rivers", "andor": "andoran", "shienar": "shienaran", "arafel": "arafellin", "kandor": "kandori", "saldaea": "saldaean", "malkier": "malkieri", "cairhien": "cairhienin",
    "tar-valon": "tar-valon", "arad-doman": "domani", "tarabon": "taraboner", "amadicia": "amadician", "ghealdan": "ghealdanin", "altara": "altaran", "murandy": "murandian", "illian": "illianer",
    "tear": "tairen", "toman-head": "toman-head", "aiel-waste": "aiel", "shara": "sharan", "seanchan": "seanchan", "seanchan-north": "seanchan", "seanchan-south": "seanchan",
    "sea-folk-islands": "seafolk", "aile-somera": "seafolk", "aile-jafar": "seafolk", "aile-dashar": "seafolk", "great-blight": "shadow", "blasted-lands": "shadow",
}
CULTURE_OF = {"mayene": "mayener", "shadar-logoth": "aridhol", "tremalking": "seafolk", "qaim": "seafolk", "cindaking": "seafolk", "far-madding": "generic", "manetheren-city": "generic", "londaren-cor": "generic"}
LANDMARK = {"white-tower": "white-tower", "tar-valon": "tar-valon", "dragonmount": "dragonmount", "stone-of-tear": "stone-of-tear", "whitebridge": "white-bridge", "shayol-ghul": "shayol-ghul",
            "tower-of-ghenjei": "tower-of-ghenjei"}
