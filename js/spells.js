// 주문 179개의 자료. 글은 언어마다 다르므로 lang/ko-spells.js와 lang/en-spells.js에 따로 있고, setLang()이 여기에 입힌다.
// 한 줄에 하나: id|원래 이름|갈래|꼬리표|영어 발음(~는 이 앱이 정한 발음)|출처 번호(비우면 해리 포터 위키)|동작 그림(100x100, 그리는 순서대로)|시작점과 방향(1 알려짐, 0 모양만 알려짐)|학년(0 금지된 주문, 비우면 연습하지 않음)|색|상황 문제의 보기에서 더 빼야 할 꼬리표나 @갈래
// 꼬리표가 하나라도 겹치는 주문은 효과가 비슷하므로 퀴즈에서 서로의 오답으로 내지 않는다.
// 학년을 바꾸면 이미 열린 미션이 다시 잠길 수 있다. 미션은 그 학년까지의 주문으로 풀 수 있어야 한다.
const TABLE = `
lumos|Lumos|light|light|LOO-mos|23|M22 86L50 14L78 86|1|1|#fff6cf|light fire spark green patronus write burn
protego|Protego|guard|shield camp|pro-TAY-goh|12|M50 92L50 8|1|1|#8fd3ff|shield disarm
ventus|Ventus|elem|wind|VEN-tuss|1|M20 12L50 90L80 12|1|1|#d8f4ec|push float
scourgify|Scourgify|heal|clean|SKUR-ji-fy|12|M74 18C42 0 20 34 48 48C80 62 72 96 26 82|1|1|#c8ecff|clean water vanish
wingardium|Wingardium Leviosa|move|float move|wing-GAR-dee-um leh-vee-OH-sa|15|M14 24C16 72 72 76 80 14L80 92|1|1|#ffe9a8|float move pull rise
incendio|Incendio|elem|fire|in-SEN-dee-oh|15|M18 88L50 12L82 88Q54 64 26 86|1|1|#ff9a3c|fire burn blast spark green light match write dragon
accio|Accio|move|pull|AH-kee-oh|5|M12 78C16 14 84 14 88 78|1|2|#ffe08a|pull float move
reducio|Reducio|thing|shrink|ruh-DOO-see-oh|18|M74 88L22 50L74 12|1|2|#b9e6ff|shrink vanish pack fold
engorgio|Engorgio|thing|grow|en-GOR-gee-oh|6|M26 12L80 50L26 88|1|2|#ffc27a|grow plant copy
expelliarmus|Expelliarmus|fight|disarm|ex-PEL-lee-ar-muss|23|M18 20L78 20L78 88|1|2|#ff8a5c|@fight @bind @dark pull push float move confuse vanish
avis|Avis|change|bird|AH-viss|6|M10 66C14 18 46 18 50 66C54 18 86 18 90 66|1|2|#ffe6a8|
alohomora|Alohomora|find|unlock|ah-LOH-ho-MOR-ah|15|M62 14.3A32 32 0 1 1 50 12L50 94|1|2|#ffd76a|unlock smash blast lock cut vanish undo release push
herbivicus|Herbivicus|thing|plant grow|her-BIV-i-cuss|15|M28 8L28 92C28 50 40 42 54 42C72 42 76 60 76 92|1|3|#a4e86a|plant grow flower water light
arresto|Arresto Momentum|bind|slow freeze|ah-REST-oh mo-MEN-tum|15|M12 88L32 12L50 84L68 12L88 88|1|3|#b7e3d0|slow freeze float soft pull rise bubble wind
flipendo|Flipendo|fight|push|fli-PEN-doh|4|M10 36L34 88L60 14C66 14 64 40 78 40C88 40 90 28 90 14|1|3|#a9c8ff|
descendo|Descendo|move|lower|deh-SEHN-doh|15|M54 58A24 24 0 1 0 30 34L32 94|1|3|#c7b8ff|pull float move sink
aguamenti|Aguamenti|elem|water|AH-gwah-MEN-tee|5|M10 44C14 86 40 84 54 50C66 18 84 16 92 48|1|3|#5cc8ff|water ice storm dig pull
riddikulus|Riddikulus|guard|boggart|ri-di-KULL-lis|5|M84 10L50 46L18 12L20 66C26 92 74 94 82 58|1|3|#ffb0d9|@change @prank color sing
stupefy|Stupefy|fight|stun sleep freeze|STEW-puh-fye|12|M50 8L50 92|1|4|#ff5a4d|
tarantallegra|Tarantallegra|prank|dance|ta-RON-ta-LEG-gra|20|M12 34C16 78 42 78 50 44C56 88 88 88 88 18|1|4|#ff9ed2|
reducto|Reducto|fight|smash blast|re-DUCK-toh|6|M22 10L28 84Q54 72 82 84Q74 60 80 34|1|4|#7fb4ff|dig vanish shrink push cut
pointme|Point Me|find|compass|POINT ME|7|M44 86L10 52L50 10L90 52L52 94L52 34|1|4|#ffdf8f|spark green light
ascendio|Ascendio|move|rise|ah-SEN-dee-oh|15|M50 46A22 22 0 1 1 28 68L30 8|1|4|#b8d4ff|rise float pull bubble choke
reparo|Reparo|heal|fix undo|reh-PAH-roh|15|M18 86C4 50 20 14 54 14C80 14 90 36 88 54C84 84 40 90 32 60C28 40 44 28 64 32|1|4|#a8ffe0|fix undo goblet
bombarda|Bombarda|fight|blast smash|bom-BAR-da|5|M66 8L50 36L80 88L20 88L44 46|1|5|#ffae5c|
ebublio|Ebublio|bind|bubble|ee-BUB-leo|5|M50 50L88 48C84 0 12 0 12 52C12 92 52 96 76 78|1|5|#a9f0ff|
furnunculus|Furnunculus|prank|boil|fur-NUN-kyoo-lus|21|M36 6C36 34 70 26 72 50C70 72 38 66 36 94|1|5|#d9e86a|
silencio|Silencio|light|mute hush|si-LEN-see-oh|15|M80 14C78 62 36 58 26 18L34 94|1|5|#c9d4ff|mute hush sleep freeze
finite|Finite Incantatem|undo|undo dark|fi-NEE-tay in-can-TAH-tem|5|M12 86L80 14L80 86L12 14|1|5|#f1f6ff|undo stun freeze legs
metelojinx|Metelojinx|elem|storm wind|meh-TELL-oh-jinks|2|M60 80C58 40 24 42 16 90C14 2 86 2 90 90|1|5|#a8bfff|
meteolojinx|Meteolojinx Recanto|undo|undo|mee-tee-OH-loh-jinks reh-KAN-toh|5|M46 84C50 42 78 44 90 88C86 2 14 2 10 88|1|6|#ffe9b0|undo proof wind vanish slow fix
tergeo|Tergeo|heal|clean|ter-GEE-oh|13|M14 46C52 46 90 44 88 24C84 4 40 8 38 42L38 94|1|6|#e8d2b0|
cistem|Cistem Aperio|find|unlock|SEES-tem a-PAIR-ee-oh|17|M40 20C8 8 -2 70 32 74C48 74 56 50 62 32L78 86L92 12|1|6|#ffcf70|
reparifarge|Reparifarge|undo|undo|reh-PAR-i-farj|22|M10 22C16 94 84 94 90 22|1|6|#b6ffd0|undo @change
titillando|Titillando|prank|tickle|ti-tee-LAN-do|21|M10 92C30 80 36 40 56 22C72 6 96 14 88 34C80 58 56 74 34 78|1|6|#ffb3c8|
revelio|Revelio|find|reveal|reh-VEL-ee-oh|15|M28 92L28 40C28 4 78 4 78 36C78 52 66 58 52 62L80 92|1|6|#9be7ff|
locomotor|Locomotor|move|move|loh-kuh-MOH-tor|15|M56 92L56 10Q46 46 12 58L92 58|1|7|#d6b3ff|
mimblewimble|Mimblewimble|prank|mute|MIM-bull-wim-bull|15|M30 20C0 40 14 74 40 64C58 56 64 34 82 44C98 56 88 80 62 80|1|7|#c9a8ff|
locomotorwibbly|Locomotor Wibbly|prank|legs dance|LOH-koh-moh-tor WIB-lee|21|M22 90C44 90 44 72 26 70C8 66 10 50 28 50C46 50 44 34 28 32C14 30 16 12 34 12L66 12C84 12 86 30 72 32C56 34 54 50 72 50C90 50 92 66 74 70C56 72 56 90 78 90|1|7|#b5f29a|
salviohexia|Salvio Hexia|guard|shield camp|SAL-vee-oh HEK-see-uh|7|M91 31C76 6 4 -8 4 47C4 84 28 93 47 93C72 93 88 84 88 64C88 48 80 44 69 44C56 44 44 56 30 69L32 20L67 71|1|7|#9ff0e0|
specialis|Specialis Revelio|find|reveal|spe-see-AL-is reh-VEL-ee-oh|15|M64 30C50 16 28 26 36 42C44 54 78 52 72 76C66 96 18 94 14 54C12 22 36 8 56 10C78 12 88 28 88 48|1|7|#f0d8ff|
patronum|Expecto Patronum|guard|patronus|ex-PEK-toh pa-TRO-num|5|M62 28C78 52 62 76 40 72C10 66 6 14 48 10C96 8 96 64 58 94|1|7|#cfeaff|@fight @guard light
crucio|Crucio|dark|pain|KROO-see-oh|9|M80 10L20 36L81 52L18 70L79 93|1|0|#ff4a3a|
imperio|Imperio|dark|control|im-PEER-ee-oh|10|M90 86L90 56L12 56L54 8L54 90|1|0|#d6e86a|
morsmordre|Morsmordre|dark|mark|morz-MOR-druh|7|M56 10C28 14 22 36 40 46C66 56 84 62 80 78C74 96 34 96 32 76C30 62 44 46 82 30|1|0|#5dff8a|
pestis|Pestis Incendium|dark|fire|PESS-tis in-SEN-dee-um|11|M10 52L56 46L38 74L80 64L92 12|1|0|#ff7a2a|
lumosmaxima|Lumos Maxima|light|light|~LOO-mos MAX-ih-mah||||||patronus fire spark green write
lumossolem|Lumos Solem|light|light|~LOO-mos SOH-lem||||||fire burn spark green
lumosduo|Lumos Duo|light|light|~LOO-mos DOO-oh||||||
sonorus|Sonorus|light|sound|~soh-NOR-us||||||
muffliato|Muffliato|light|hush mute|muff-LEE-ah-toe|0|M18 44C22 12 48 2 68 6C74 12 74 22 70 28L48 36L72 48L48 58L70 70C74 102 20 102 16 74|0|||sleep confuse camp
flagrate|Flagrate|light|write|~flah-GRAH-tay||||||spark green fire burn color cut
vermillious|Vermillious|light|spark|vur-MILL-ee-us|0|M56 6C30 34 28 62 40 68C60 76 72 44 56 42C42 44 48 72 54 94|0|||
verdimillious|Verdimillious|light|green|~VUR-dih-MILL-ee-us||||||
vermillioustria|Vermillious Tria|light|spark|~vur-MILL-ee-us TREE-ah||||||
periculum|Periculum|light|spark|~peh-RIK-yoo-lum||||||green light write compass fire smoke sound mark patronus blast
cantis|Cantis|light|sing|CAN-tis|0|M44 62C40 40 16 40 14 62C12 84 50 92 62 56C68 38 68 22 68 6C74 32 84 40 96 42|0|||
incendiotria|Incendio Tria|elem|fire|~in-SEN-dee-oh TREE-ah||||||
inflamare|Inflamare|elem|fire|~in-flah-MAR-ay||||||
lacarnum|Lacarnum Inflamari|elem|fire|la-KAR-num in-flah-MAR-ee|0|M6 84L50 12C90 30 100 60 88 94C74 66 50 68 36 84|0|||
flagrante|Flagrante|elem|burn fire|flah-GRAHN-tay|0|M78 8L22 84C14 92 10 90 10 76L10 24C10 8 16 6 24 16L78 92|0|||
aquaeructo|Aqua Eructo|elem|water|~AH-kwah ee-RUK-toh||||||
glacius|Glacius|elem|ice|GLAY-see-us|0|M4 76C24 68 30 56 36 34C44 10 48 60 54 60C62 56 62 14 72 8C82 10 72 56 90 60C106 70 92 86 84 86C74 88 70 78 60 78C52 80 44 90 28 84|0|||float
glaciusduo|Glacius Duo|elem|ice|~GLAY-see-us DOO-oh||||||
fumos|Fumos|elem|smoke|FYOO-moss|0|M94 86L66 50C46 10 10 10 8 48C8 84 50 86 66 50L94 14|0|||bind blind
fumosduo|Fumos Duo|elem|smoke|~FYOO-moss DOO-oh||||||
nebulus|Nebulus|elem|smoke|NEB-yoo-lus|3|M6 78C12 56 20 44 32 36C42 44 38 56 30 54C22 50 26 40 36 34C46 28 56 28 66 34C76 42 74 54 66 54C60 50 62 40 70 36C82 46 88 58 94 74|0|||
flipendomaxima|Flipendo Maxima|fight|push|~fli-PEN-doh MAX-ih-mah|0|M10 40L34 90L60 14C70 14 66 46 80 44C90 42 90 30 90 16|0|||
flipendotria|Flipendo Tria|fight|push|~fli-PEN-doh TREE-ah||||||
bombardamaxima|Bombarda Maxima|fight|blast smash|~bom-BAR-da MAX-ih-mah||||||
confringo|Confringo|fight|blast smash|con-FRING-go|0|M18 16L82 16L18 84L82 84|0|||
expulso|Expulso|fight|blast smash push|~ex-PUHL-soh||||||
fracto|Fracto Strata|fight|smash blast|~FRAK-toh STRAH-tah||||||
finestra|Finestra|fight|smash blast|~fih-NESS-trah||||||unlock smash blast push shoot vanish
everte|Everte Statum|fight|push|~eh-VUR-tay STAH-tum||||||
oppugno|Oppugno|fight|attack|~oh-PUG-noh||||||
waddiwasi|Waddiwasi|fight|shoot push|wah-deh-WAH-see|0|M72 94C34 80 34 30 62 6C90 34 92 54 78 68|0|||
protegototalum|Protego Totalum|guard|shield camp|~pro-TAY-goh toh-TAH-lum||||||
protegomaxima|Protego Maxima|guard|shield camp|~pro-TAY-goh MAX-ih-mah||||||
protegohorribilis|Protego Horribilis|guard|shield camp|~pro-TAY-goh horr-IB-ih-lis||||||
fiantoduri|Fianto Duri|guard|shield camp|~fee-AHN-toh DOO-ree||||||
caveinimicum|Cave Inimicum|guard|camp hide|CAH-vay uh-NIM-i-kuhm|0|M30 8C80 16 80 84 30 92|0|||shield repel smoke blind confuse
repelloinimicum|Repello Inimicum|guard|repel push shield camp|~reh-PEL-oh ih-NIM-ih-kum||||||
repellomuggletum|Repello Muggletum|guard|repel camp|~reh-PEL-oh MUG-ul-tum||||||shield camp hide push confuse memory smoke sleep control
araniaexumai|Arania Exumai|guard|spider|ah-RAHN-ee-a EX-oo-may|0|M4 90C8 62 14 34 20 12C24 50 40 82 56 84C92 88 88 22 58 22C28 22 26 74 56 78C80 78 84 40 88 12C90 40 94 64 97 90|0|||@fight @elem @dark @guard @bind @thing
avadakedavra|Avada Kedavra|dark|kill|a-VAH-dah ke-DAH-vra|8|M46 8L28 46L74 42L50 94|0|||
sectumsempra|Sectumsempra|dark|cut|~SEK-tum-SEM-prah||||||
oculusreparo|Oculus Reparo|heal|fix|~OK-yoo-lus reh-PAH-roh||||||fix undo
harmonia|Harmonia Nectere Passus|heal|fix|~har-MOH-nee-ah NEK-teh-ray PAH-sus||||||
episkey|Episkey|heal|wound|eh-PIS-kee|0|M56 12A38 38 0 1 1 44 12|0|||wound bandage bone clean
vulnera|Vulnera Sanentur|heal|wound|VUL-ner-ah sah-NEN-tour|0|M62 10C88 16 94 46 84 68C74 58 64 70 74 76C84 78 86 70 82 72C70 96 40 96 26 78C38 78 36 64 26 68C18 74 26 82 28 80C12 62 8 48 12 36C24 42 26 28 16 26C10 30 10 38 14 40C16 22 28 10 44 8|0|||
ferula|Ferula|heal|wound bandage|fer-ROOL-lah|0|M18 6L24 60C30 100 46 94 52 70C60 44 78 50 88 92|0|||wound bone rope
rennervate|Rennervate|heal|wake|~REN-ur-vayt||||||undo wound water
anapneo|Anapneo|heal|choke|~ah-NAP-nee-oh||||||wound undo vanish pull shrink push release
brackium|Brackium Emendo|heal|bone wound|~BRAK-ee-um eh-MEN-doh||||||
skurge|Skurge|heal|clean|~SKURJ|14|M62 40C90 28 104 46 96 62C88 76 72 72 60 62C58 90 44 100 28 94C10 84 14 66 34 50C12 36 8 18 26 8C46 0 58 14 62 38|0|||clean vanish water
carperetractum|Carpe Retractum|move|pull|~KAR-pay reh-TRAK-tum||||||
depulso|Depulso|move|push|de-PUHL-so|0|M10 24C18 90 82 90 90 24|0|||
levioso|Levioso|move|float|~leh-vee-OH-soh||||||
mobiliarbus|Mobiliarbus|move|float move|mo-bil-lee-AR-bus|0|M74 8L46 48C44 28 48 6 38 6C18 16 18 76 36 92C48 98 62 88 76 82|0|||
mobilicorpus|Mobilicorpus|move|float move|moh-bil-lee-COR-pus|0|M72 44L46 44C44 28 46 6 36 6C16 16 16 76 34 92C46 98 62 90 76 86|0|||float move wake pull
piertotum|Piertotum Locomotor|move|move animate|~peer-TOH-tum loh-koh-MOH-tor||||||move animate attack
alarte|Alarte Ascendare|move|rise|~ah-LAR-tay ah-SEN-dah-ray||||||
colloportus|Colloportus|find|lock|cull-low-PORE-tus|16|M8 22L88 22L88 48L34 48L34 88|0|||shield repel camp stone
dissendium|Dissendium|find|unlock|~dih-SEN-dee-um||||||unlock smash blast animate move
homenum|Homenum Revelio|find|reveal|hoh-MUN-num reh-VEH-lee-oh|0|M12 6L38 48C14 66 20 94 50 94C80 94 86 66 62 48L88 6|0|||reveal light mind
aparecium|Aparecium|find|reveal|AH-par-EH-see-um|8|M6 60C20 30 30 32 30 60C40 30 48 34 46 60C56 32 64 36 62 58C72 44 78 50 94 54|0|||reveal light write fire burn undo
apparevestigium|Appare Vestigium|find|reveal|ah-PAR-ay ves-TEE-jee-um|0|M30 8L62 8C104 14 106 84 60 90C24 92 14 44 48 32C80 28 84 84 50 90C0 94 -4 26 42 20|0|||reveal light compass
priorincantato|Prior Incantato|find|reveal history|~PRY-or in-kan-TAH-toh||||||reveal mind
partis|Partis Temporus|find|path|~PAR-tis TEM-por-us||||||water ice wind undo storm
serpensortia|Serpensortia|change|snake|ser-pen-SOR-she-uh|0|M52 6C46 36 46 64 52 94|0|||
orchideous|Orchideous|change|flower|or-KID-ee-us|0|M50 94L50 50C88 50 92 8 50 8C8 8 8 62 50 62L82 62|0|||flower plant pull
ectomatic|Ectomatic|change|ecto|~EK-toh-MAT-ik||||||
felixempra|Felixempra|change|potion|~FEE-lik-SEM-prah||||||
avifors|Avifors|change|bird|AH-vi-fors|0|M8 78C30 66 44 40 36 22C28 14 18 30 24 52C32 82 52 80 60 66C66 52 70 72 74 78C78 60 86 58 94 62|0|||
felifors|Felifors|change|cat|FEE-li-forz|0|M8 16C14 102 88 102 92 16L50 16L50 46|0|||
strigiforma|Strigiforma|change|owl|stri-jee-FORE-mah|0|M4 74C30 66 40 46 36 32C30 16 18 26 22 48C26 74 50 74 62 64C78 48 82 34 74 26C64 20 58 36 64 54C70 74 84 74 96 74|0|||
veraverto|Vera Verto|change|goblet|vair-uh VAIR-toh|0|M4 92C20 50 40 22 60 20C72 18 62 78 76 76C88 72 82 14 97 14|0|||
ducklifors|Ducklifors|change|bird|~DUK-lih-forz||||||
draconifors|Draconifors|change|dragon|~drah-KOH-nih-forz||||||
lapifors|Lapifors|change|rabbit|~LAP-ih-forz||||||
flintifors|Flintifors|change|match|~FLIN-tih-forz||||||
herbifors|Herbifors|change|flower plant|~HUR-bih-forz||||||
snufflifors|Snufflifors|change|mouse|~SNUFF-lih-forz||||||
piscifors|Piscifors|change|fish|~PIS-ih-forz||||||
pullus|Pullus|change|bird|~PULL-us||||||
vermiculus|Vermiculus|change|bug|~vur-MIK-yoo-lus||||||
diminuendo|Diminuendo|thing|shrink|dim-IN-you-end-oh|0|M12 10L70 14C100 22 84 32 60 36C28 42 30 60 52 62C74 64 62 80 58 94|0|||
inflatus|Inflatus|thing|grow|in-FLAY-tus|0|M20 90C26 -16 74 -16 80 90|0|||
colovaria|Colovaria|thing|color|co-loh-VA-ree-ah|0|M22 92C26 62 44 56 58 50C72 42 76 28 78 8|0|||color
duro|Duro|thing|stone|DYOO-roh|19|M28 92L28 10C96 8 90 90 44 90|0|||
spongify|Spongify|thing|soft|SPUN-ji-fye|0|M10 56C12 12 30 10 38 32C46 8 60 12 62 32C74 2 96 12 90 36C88 58 80 72 70 86|0|||slow float rise
geminio|Geminio|thing|copy|~jeh-MIN-ee-oh||||||copy
evanesco|Evanesco|thing|vanish|ev-an-ES-ko|0|M44 6C40 40 76 22 74 40C70 52 14 56 16 66C24 78 96 66 96 84C94 92 40 90 6 94|0|||vanish clean shrink sink water
evanesce|Evanesce|thing|vanish|~ev-ah-NESS||||||
deletrius|Deletrius|thing|vanish|de-LEE-tree-us|0|M36 12C70 6 86 10 88 30C92 90 84 90 50 90C14 90 14 80 14 50C14 34 16 26 20 18|0|||
defodio|Defodio|thing|dig smash|deh-FOH-dee-oh|19|M22 94L22 56C22 48 26 48 34 48L72 48C80 48 80 44 80 36L80 6|0|||dig smash blast vanish pull float rise
deprimo|Deprimo|thing|dig smash blast|deh-PREEM-oh|0|M84 94C72 84 72 60 72 40C72 14 60 12 30 14C4 16 6 56 30 58C50 62 80 56 96 52|0|||
orbis|Orbis|thing|sink|~OR-bis||||||
diffindo|Diffindo|thing|cut|deef-IN-doe|0|M12 40C22 22 30 14 44 10L54 90C70 84 82 74 90 58|0|||cut smash release burn fire unlock undo vanish
impervius|Impervius|thing|proof|im-PUR-vee-us|0|M6 86C28 56 66 60 82 88L82 8|0|||proof clean shield undo wind storm
pack|Pack|thing|pack|PACK|0|M6 92L26 22C30 6 38 10 40 22L42 78C46 90 56 88 56 76L56 50C58 44 72 44 74 50L76 80C80 90 92 88 92 76L92 6|0|||pack pull shrink clean vanish move float
erecto|Erecto|thing|build|~eh-REK-toh||||||camp shield rise grow move float fix
petrificus|Petrificus Totalus|bind|freeze|pe-TRI-fi-cus to-TAH-lus|16|M28 26C4 34 8 78 30 76C52 74 44 52 48 46C52 40 60 40 88 40L88 66|0|||
petrificustria|Petrificus Totalus Tria|bind|freeze|~pe-TRI-fi-cus to-TAH-lus TREE-ah||||||
immobulus|Immobulus|bind|freeze slow|ih-MOH-byoo-luhs|0|M20 90L80 14L20 14L80 90|0|||
impedimenta|Impedimenta|bind|freeze slow|im-PED-i-MEN-ta|19|M8 46C34 56 66 56 92 46|0|||
incarcerous|Incarcerous|bind|rope|in-KAR-ser-us|0|M6 82C34 50 40 36 58 20C84 4 96 40 80 56C60 72 14 64 14 38C14 10 42 8 56 28C70 52 78 74 96 76|0|||
brachiabindo|Brachiabindo|bind|rope|brah-kee-ah-BIND-do|0|M20 8C70 4 94 24 88 52C80 88 16 84 14 50C14 14 70 18 66 48C62 68 30 64 34 44C40 26 60 42 54 62L44 94|0|||
fulgari|Fulgari|bind|rope|FULL-gar-ee|0|M4 48L40 48C56 50 56 80 42 80C28 80 28 50 44 48L66 48C82 46 82 16 68 16C54 16 54 46 70 48L96 48|0|||
locomotormortis|Locomotor Mortis|bind|legs|LOH-koh-moh-tor MOR-tis|16|M48 8C52 40 54 56 46 58C24 62 16 60 16 72C16 88 20 86 86 84|0|||
colloshoo|Colloshoo|bind|shoe legs|CAWL-low-shoo|16|M12 8C12 70 14 84 26 84L76 86C94 80 96 44 82 40L48 36|0|||
levicorpus|Levicorpus|bind|hang float|leh-vee-COR-pus|0|M70 6C48 22 34 36 34 50C34 74 84 56 88 76C88 90 70 88 18 88|0|||
obscuro|Obscuro|bind|blind|ob-SKOO-roh|0|M36 10C0 14 2 60 36 66C76 72 100 50 90 28C80 14 64 14 58 18C46 34 32 64 14 86|0|||smoke vanish freeze hide camp confuse sleep dark
obliviate|Obliviate|mind|memory|oh-BLI-vee-ate|8|M50 92L44 70C6 74 2 18 42 12C90 4 106 64 64 70L66 86|0|||memory confuse sleep control
confundo|Confundo|mind|confuse|con-FUN-doe|0|M40 8L78 70C84 86 78 88 68 88L14 88|0|||
somnium|Somnium|mind|sleep|~SOM-nee-um|0|M6 12C50 8 56 10 46 22L30 40C28 44 30 44 40 44L72 42C80 42 80 46 74 54L54 76C50 84 54 84 96 80|0|||
legilimens|Legilimens|mind|mind|leh-JILL-ih-mens|0|M14 20C18 2 34 10 28 28C10 60 24 76 48 74C76 72 90 40 72 8C62 18 56 12 44 8C34 40 40 74 48 96|0|||
rictusempra|Rictusempra|prank|tickle|ric-tuh-SEM-pra|16|M6 70C30 70 28 34 54 30L94 36C80 60 56 82 40 76C34 66 48 56 58 52|0|||
densaugeo|Densaugeo|prank|teeth|den-SAU-jee-oh|0|M74 6C76 30 62 24 36 48C30 60 34 76 36 94|0|||
slugulus|Slugulus Eructo|prank|slug|slug-YOU-lus eh-RUCK-toe|0|M88 8L20 34L20 88C20 92 24 92 30 90L78 70C84 66 84 64 84 56L84 26|0|||
mucus|Mucus ad Nauseam|prank|cold|MYOO-kus ahd NAW-zee-um|0|M10 40L22 86L36 12C46 44 56 40 68 38C68 64 80 70 96 64|0|||
mucustria|Mucus ad Nauseam Tria|prank|cold|~MYOO-kus ahd NAW-zee-um TREE-ah||||||
melofors|Melofors|prank|pumpkin|MEL-oh-fors|0|M56 94C4 84 0 20 48 10C30 22 28 40 40 42C48 44 52 38 52 34C52 44 66 44 68 34C70 46 92 42 88 26C86 14 80 10 70 10|0|||
anteoculatia|Anteoculatia|prank|antler|an-tee-oh-kyoo-LAY-chee-ah|0|M8 90C40 90 44 40 62 18C74 2 96 12 90 28C86 42 68 38 72 26|0|||
engorgioskullus|Engorgio Skullus|prank|grow head|~en-GOR-jee-oh SKULL-us||||||
langlock|Langlock|prank|mute|LANG-lock|0|M10 74C40 78 78 46 80 20C76 0 48 40 46 94|0|||
oscausi|Oscausi|prank|mute|~oss-KOW-zee||||||
entomorphis|Entomorphis|prank|bug|en-toh-MOR-fis|0|M10 92C16 50 30 20 52 10C46 30 32 60 30 86C36 60 56 24 78 14C70 40 56 56 50 80C60 86 80 84 96 82|0|||
peskipiksi|Peskipiksi Pesternomi|prank|nonsense|~PESS-kee-PIK-see PESS-ter-NOH-mee||||||
eyeofrabbit|Eye of rabbit, harp string hum, turn this water into rum|prank|nonsense|||||||
sunshine|Sunshine, daisies, butter mellow, turn this stupid, fat rat yellow|prank|nonsense color|||||||
nox|Nox|undo|dark|NOKSS|16|M6 88C18 44 44 16 88 36C40 30 34 90 94 84|0|||undo hush blind smoke
quietus|Quietus|undo|hush sound mute|~KWY-eh-tus||||||
surgito|Surgito|undo|undo|SUR-jee-toh|0|M62 4L62 74C62 98 22 98 22 72C22 50 78 46 78 68C78 86 46 86 48 70|0|||
liberacorpus|Liberacorpus|undo|unhang undo release|~LIB-er-ah-KOR-pus||||||undo release lower float slow soft
relashio|Relashio|undo|release|ruh-LASH-ee-oh|0|M6 84C6 56 10 50 26 50L76 50C90 50 94 42 94 14|0|||@fight @bind @dark cut undo release rise light @elem
emancipare|Emancipare|undo|release|~ee-MAN-sih-PAR-ay||||||unlock cut undo release smash vanish fire burn
vipera|Vipera Evanesca|undo|snake vanish|vee-PARE-uh eh-vuh-NES-kuh|0|M94 12L52 16C38 18 40 32 36 50C34 76 8 80 6 60C8 42 28 42 36 64C44 88 70 84 76 54|0|||snake vanish undo @fight @dark @bind burn fire ice @change shield camp repel`;
const words = t => t ? t.split(' ') : [];
export const ALL = TABLE.trim().split('\n').map(l => {
  const [id, name, cat, tags, pron, src, path, known, year, color, not] = l.split('|');
  return { id, name, cat, tags: words(tags), pron: pron.replace(/^~/, ''), guess: pron[0] === '~', src: src === '' ? -1 : +src, path, known: known === '1', year: year === '' ? null : +year, color, not: words(not) };
});
export const byId = Object.fromEntries(ALL.map(s => [s.id, s]));

// 학년이 있는 주문: 시작점과 방향이 확실히 알려져 있어 연습, 미션, 시험, 퀴즈에 모두 나온다
export const SPELLS = ALL.filter(s => s.year !== null);
// 모양만 알려진 주문: 연구실에서 시작점과 방향을 정하면(lab.js) PLAY에 들어와 다른 주문처럼 시전하고 획득할 수 있다
export const LAB = ALL.filter(s => s.path && !s.known), PLAY = [...SPELLS];
const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
export function sample(path, n = 120) {
  probe.setAttribute('d', path); const L = probe.getTotalLength();
  return Array.from({ length: n }, (_, i) => { const p = probe.getPointAtLength(L * i / (n - 1)); return { x: p.x, y: p.y }; });
}
for (const s of SPELLS) s.pts = sample(s.path);
export const YEARS = [1, 2, 3, 4, 5, 6, 7], ofYear = y => SPELLS.filter(s => s.year === y);

// 고른 언어의 글을 주문에 입힌다
export function dress(text) {
  for (const l of text.trim().split('\n')) {
    const [id, title, effect, steps, ask, sit, say] = l.split('|'), s = byId[id];
    Object.assign(s, { title: title || s.name, effect, steps: steps.split(' > '), ask, sit, say: [title || s.name, s.name, ...(say ? say.split(',') : [])] });
  }
}
