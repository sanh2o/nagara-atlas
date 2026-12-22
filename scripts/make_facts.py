"""City facts and day profiles. checked=True means the figure was seen in a source during this build; the source is a search extract unless noted."""
import json, pathlib
D = pathlib.Path(__file__).resolve().parents[1]/"data"
SRC = {
 "censusdepth": ("CensusDepth, ACS 5-year median for the metro, 2023", "https://censusdepth.com/trends/metros/houston-pasadena-the-woodlands-tx/commute-time"),
 "houcity": ("City of Houston, ACS 2020-24: 761,115 of 1,124,668 workers drive alone", "https://311.houstontx.gov/planning/Demographics/2024-council-district-tables/18-means-of-transportation-to-work.pdf"),
 "bls": ("BLS, Houston consumer spending, January 2026", "https://www.bls.gov/regions/southwest/news-release/2026/consumerexpenditures_houston_20260105.htm"),
 "bcn": ("Ajuntament de Barcelona, mobility session, 2024", "https://www.barcelona.cat/mobilitat/sites/default/files/2024-05/240509_Sessi%C3%B3%206_Mobilitat%20i%20Sostenibilitat_Part%201.pdf"),
 "numbeo": ("Numbeo, crowdsourced, 163 contributors", "https://www.numbeo.com/traffic/in/Barcelona"),
 "sg": ("Singapore Census 2020, release 2", "https://www.singstat.gov.sg/-/media/files/publications/cop2020/sr2/executive-summary2.pdf"),
 "tk": ("2021 Survey on Time Use, quoted by a property blog", "https://arealty.jp/blog/tokyo-commute-times-apartment-guide/"),
 "tkm": ("2018 Tokyo person trip survey, quoted by a blog", "https://brandondonnelly.com/category/mobility/p/16"),
 "sz": ("Shenzhen Government Online / China Daily, January 2026", "https://www.sz.gov.cn/en_szgov/news/latest/content/post_12609890.html"),
 "szv": ("Studies of Shenzhen urban villages; estimates run from half to 60%", "https://penniur.upenn.edu/uploads/media/13_Wang.pdf"),
 "mumr": ("Thesis on Mumbai train travel: 1.5 hours a day for rail users", "https://core.ac.uk/download/223060327.pdf"),
 "mums": ("Census of India 2011, share of households", "https://www.slideshare.net/avinashsinha3551/housing-stock-amenities-assets-in-slums-census-2011"),
 "mumw": ("World Bank household survey, 2004: main mode to work", "https://openknowledge.worldbank.org/entities/publication/fae8368e-daef-57e7-9dc0-0eabf5cf364e/full"),
 "mumf": ("Asterisk; NYU Marron Institute (A. Bertaud)", "https://asteriskmag.com/issues/05/the-ruin-of-mumbai"),
 "man": ("Student article, 2015, seen only in a search summary; weak, no link kept", ""),
 "mans": ("World Bank policy note, 2012 data; other sources say 20-35%", "https://documents1.worldbank.org/curated/en/904471495808486974/pdf/115310-PN-P156898-PUBLIC-Policy-Notes-Inclusive-Growth-FINAL.pdf"),
 "lag": ("World Bank brief: about four hours a day", "https://thedocs.worldbank.org/en/doc/9807eea1f8c4b3fd9199798ca33144f8-0090012025/original/Lagos-2pgs.pdf"),
 "lagm": ("Oliver Wyman Forum", "https://www.oliverwymanforum.com/mobility/how-urban-mobility-can-help-cities-limit-climate-change/lagos.html"),
 "lags": ("UN news report, 2006: two in three", "https://www.thenewhumanitarian.org/Report/60811/NIGERIA-Lagos-the-mega-city-of-slums"),
 "owid": ("Our World in Data, national average", "https://ourworldindata.org/grapher/per-capita-electricity-generation"),
 "sim": ("This project's simulation", ""), "ghsl": ("EU Joint Research Centre, GHSL R2023A, year 2025", "https://human-settlement.emergency.copernicus.eu/"),
}
f = lambda v, s, ok=True, note="": dict(v=v, src=s, checked=ok, note=note)
C = {
 "houston": dict(name="Houston", country="United States", line="Four million people spread so thin that a car is the entrance ticket.", commute=f(30,"censusdepth"), car=f(68,"houcity",note="drive alone, city"), informal=f(0,"",False), elec=f(13015,"owid"), pm=f(7.5,"owid"), law="No zoning code; parking and lot rules shape it instead"),
 "barcelona": dict(name="Barcelona", country="Spain", line="Seven storeys, shops below, and most errands on foot.", commute=f(30,"numbeo"), car=f(20,"bcn",note="private vehicle, just under"), informal=f(0,"",False), elec=f(6011,"owid"), pm=f(10,"owid"), law="Block-by-block height limits"),
 "singapore": dict(name="Singapore", country="Singapore", line="Tall homes and state land bought room for trees.", commute=f(45,"sg",note="median, train only; by car 30"), car=f(21,"sg",note="car only, to work"), informal=f(0,"",False), elec=f(10246,"owid"), pm=f(12.2,"owid"), law="Plot ratios set parcel by parcel, very high in the centre"),
 "tokyo": dict(name="Tokyo", country="Japan", line="Low, tight and endless: the railway does what height does elsewhere.", commute=f(48,"tk"), car=f(27,"tkm"), informal=f(0,"",False), elec=f(8366,"owid"), pm=f(10.5,"owid"), law="National zoning; housing allowed almost everywhere"),
 "shenzhen": dict(name="Shenzhen", country="China", line="Built in forty years, with half its people in the villages it swallowed.", commute=f(33,"sz"), car=f(None,"",False), informal=f(50,"szv",note="live in urban villages: crowded, not illegal in the usual sense"), elec=f(7474,"owid"), pm=f(31.3,"owid"), law="High plan ratios; villages reached about 2.7 on their own (2004)"),
 "mumbai": dict(name="Mumbai", country="India", line="Already denser than the city we designed, with a fraction of the space.", commute=f(45,"mumr",note="rail users"), car=f(None,"",False,"44% walked to work in 2004"), informal=f(41,"mums",note="households, 2011"), elec=f(1422,"owid"), pm=f(44.2,"owid"), law="Base FSI 1.33 in the island city, 1.0 in the suburbs, before purchased extras"),
 "manila": dict(name="Manila", country="Philippines", line="The highest peaks of all: whole districts above 300,000 per square km.", commute=f(46,"man",False), car=f(None,"",False), informal=f(11,"mans",note="low estimate, 2012"), elec=f(1054,"owid"), pm=f(23.1,"owid"), law="Limits vary by city within the metro"),
 "lagos": dict(name="Lagos", country="Nigeria", line="Four hours a day on the road, for a job that pays by the day.", commute=f(120,"lag"), car=f(27,"lagm"), informal=f(66,"lags",note="old estimate"), elec=f(175,"owid"), pm=f(50,"owid"), law="Low plan limits, weakly enforced"),
}
pop = json.loads((D/"population.json").read_text()); en = {e["site"]: e for e in json.loads((D/"energy.json").read_text())}
j = pop["jobTime"]
C["design"] = dict(name="The design", country="Hot, humid desert coast", line="Ten storeys, no cars, and a garden within 160 metres of every door.", commute=f(round(j["p50"]),"sim"), car=f(0,"sim"), informal=f(None,"",False), elec=f(round(en["abudhabi"]["kwhDay"]*365),"sim",note="everything except heavy industry"), pm=f(None,"",False), law="Floor area ratio 2.6 over the whole city, streets and gardens included")
# Day profiles. Composites written for this project, not survey respondents: who, home m2/person, minutes one way, mode, paid work or study, sleep, chores and care, body care and meals
W = {
 "houston": [("Warehouse packer, two buses",32,65,"bus",510,455,130,95),("Office worker, two-car house",65,30,"car",505,500,115,110),("Engineer in a master-planned suburb",90,42,"car",525,480,105,110),("Oil trader, tower by Memorial Park",140,12,"car",580,440,45,105),("Home carer without a car, three clients",24,100,"bus",480,430,140,80)],
 "barcelona": [("Hotel cleaner, lives in L'Hospitalet",24,38,"metro",460,470,160,125),("Clerk in the Eixample",33,30,"metro",465,490,130,140),("Architect who cycles",44,18,"bike",490,480,100,140),("Retired, inherited flat",60,0,"walk",0,510,170,170),("Courier, rents a room",11,55,"bike",620,430,70,85)],
 "singapore": [("Cleaner, three-room public flat",20,55,"metro",560,430,120,95),("Technician, four-room public flat",27,48,"metro",530,430,95,110),("Banker, condominium",42,30,"car",580,420,60,105),("Family with a landed house and driver",110,20,"car",540,440,30,110),("Migrant builder in a dormitory",5,60,"bus",660,420,60,70)],
 "tokyo": [("Shop worker in Adachi",19,42,"metro",520,440,125,120),("Office worker, one change of train",26,48,"metro",560,430,90,125),("Manager, house in Setagaya",38,45,"metro",590,420,60,120),("Works from home in Minato",55,0,"walk",500,460,80,140),("Commutes from outer Saitama",36,95,"metro",570,380,60,95)],
 "shenzhen": [("Assembly worker, urban village",10,15,"walk",640,460,60,95),("Programmer, rented flat",22,33,"metro",600,450,60,110),("Couple who bought in 2009",34,30,"car",540,450,85,115),("Developer in Nanshan",95,15,"car",560,430,30,110),("Rider for a delivery app",7,20,"bike",720,410,35,70)],
 "mumbai": [("Domestic worker, slum near her clients",4,20,"walk",540,430,210,85),("Clerk, suburban train from Kalwa",9,70,"metro",530,420,95,100),("Manager, two-bedroom in Thane",18,65,"car",560,420,60,105),("Family on Malabar Hill",90,15,"car",500,450,20,120),("Porter who sleeps at the market",2,5,"walk",690,400,45,70)],
 "manila": [("Vendor, riverside settlement",5,25,"walk",600,440,120,90),("Call-centre agent, three rides",11,75,"bus",540,410,80,95),("Supervisor, car on the EDSA",22,70,"car",550,410,60,100),("Resident of a gated village",120,20,"car",500,450,20,115),("Guard who commutes from Cavite",12,140,"bus",600,360,30,60)],
 "lagos": [("Trader, one room in Mushin",5,60,"bus",600,400,150,85),("Bank clerk, Ikorodu to the Island",10,120,"bus",540,370,85,85),("Manager with a car in Ajah",22,105,"car",540,380,60,90),("House and generator in Ikoyi",90,20,"car",520,440,20,115),("Fish smoker in Makoko",4,5,"walk",620,410,230,80)],
}
W["design"] = [("Canteen cook, shift work",20,round(j["p25"]),"pod",500,470,125,115),("Technician, two changes of level",28,round(j["p50"]),"pod",495,480,110,125),("Lab manager across town",36,round(j["p75"]),"pod",520,470,90,125),("Works in her own building",55,3,"walk",480,480,95,140),("Airport night shift, far edge",19,round(j["p95"]),"pod",540,430,110,100)]
# Fairness rule: residents of the design get the mean work, sleep, chores and body-care time of the four rich cities, so only travel differs.
for k, r in enumerate(W["design"]):
    ref = [W[c][k] for c in ("houston", "barcelona", "singapore", "tokyo")]; W["design"][k] = r[:4] + tuple(round(sum(x[i] for x in ref)/4) for i in (4, 5, 6, 7))
SPEED = dict(car=36, metro=32, bus=14, bike=15, walk=4.5, pod=22); KWH = dict(car=.75, metro=.06, bus=.12, bike=.05, walk=0, pod=.09)
people = {}
for c, rows in W.items():
    o = []
    for k, (who, m2, one, mode, work, sleep, chores, body) in zip(("lower quarter", "middle", "upper quarter", "outlier with most", "outlier with least"), rows):
        other = {"car": 35, "bus": 25}.get(mode, 20); travel = 2*one + other; free = 1440-travel-work-sleep-chores-body; assert free > 0, (c, who, free)
        km = 2*one/60*SPEED[mode]; o.append(dict(band=k, who=who, m2=m2, one=one, mode=mode, sleep=sleep, body=body, chores=chores, work=work, travel=travel, free=free, km=round(km), kwh=round(km*KWH[mode], 1), years=round(2*one*230*40/60/24/365, 1)))
    people[c] = o
st = {p.stem: json.loads(p.read_text()) for p in (pathlib.Path.home()/"nagaradata/build").glob("*.json") if p.stem in C}
json.dump(dict(src=SRC, cities=C, people=people, grid=st), open(D/"facts.json", "w"), ensure_ascii=False)
for c in people: print(c, [p["free"] for p in people[c]], [p["travel"] for p in people[c]])
