const SOURCE = 'https://www.dpm.org.cn/collection/paint/228226.html';
export const ARTWORK = { width: 38414, height: 1800, original: { src: 'assets/qingming-original.jpg' } };
export const objects = {
  hat: {name:'斗笠',icon:'hat',category:'服饰',subtitle:'一顶清风，半日行路',use:'宽檐遮日，也替赶路人挡住风雨。轻便的斗笠，陪着行人穿过田野与街市。',craft:'传统斗笠以竹篾编骨，辅以叶片等材料。画中可见行人头上的宽檐笠，细部材质无法仅凭笔墨确定。',scene:'酒楼近旁，留意行人的头顶。',source:'https://www.museumschina.cn/collection/details?id=a88c1df80b1364d859f9db099a5d2ece5',sourceName:'宋竹编斗笠 · 馆藏参照'},
  umbrella: {name:'纸伞',icon:'umbrella',category:'器具',subtitle:'一方荫凉，市井片刻',use:'一柄伞，撑开街边的一方荫凉。商贩与行旅在伞下停驻，买卖之间，日子缓缓流过。',craft:'伞骨与伞面共同撑起弧形轮廓。画中的圆伞清晰可见；伞面材质以传统纸伞作理解参照，并非画面鉴定。',scene:'虹桥一端，有一面圆圆的伞。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  cart: {name:'独轮车',icon:'cart',category:'交通',subtitle:'一轮载物，往来城郭',use:'一只车轮，承起行李与货物。车夫推着小车穿行街市，把城里城外的日常连在一起。',craft:'车轮置于车架中部，便于在窄路转向。画中独轮车是汴京运输的一个缩影，木架与货载都落在细密笔墨间。',scene:'沿街往桥头走，看看运货人的身旁。',source:'https://www.dpm.org.cn/forum_detail/99722.html',sourceName:'清明上河图讲座 · 故宫博物院'},
  wine: {name:'酒器',icon:'jar',category:'饮食',subtitle:'街头一盏，满城酒香',use:'盛酒、斟酒、共饮，大小器皿各司其职。街边的一席杯壶，留住了汴京人的片刻闲暇。',craft:'宋人的日常酒器常见陶瓷制品。此处桌上可见成组器皿，酒器用途结合酒肆场景推断，无法据画面确认每件器形。',scene:'酒楼外的一方桌面，藏着杯壶。',source:'https://www.dpm.org.cn/collection/ceramic/226833.html',sourceName:'宋代陶瓷酒器 · 馆藏参照'},
  boat: {name:'货船',icon:'boat',category:'交通',subtitle:'一河舟楫，满载人间',use:'粮食与百货沿汴河而来，维系着京城的日常。船工与岸上的人一同忙碌，河道上满是生活。',craft:'船体、篷屋与绳索，把水运的繁忙凝在这一瞬。再看虹桥下的漕船，船工正放倒桅杆，准备穿桥。',scene:'汴河水面，寻一艘满载的大船。',source:SOURCE,sourceName:'张择端清明上河图卷 · 故宫博物院'},
  bowl: {name:'瓷碗',icon:'bowl',category:'器具',subtitle:'一器烟火，千年青色',use:'从饭碗到酒器，陶瓷融入宋人的日常。摊上的浅碗，为画中的市井添了一笔寻常。',craft:'延伸鉴赏：南宋龙泉窑青瓷莲瓣纹碗。粉青釉覆着层层莲瓣，瓣棱宛如初绽的花。此藏品并非画中同一器物，画内窑口亦无从确认。',scene:'桥边摊位，细看摊主面前的器皿。',source:'https://digitalarchive.npm.gov.tw/Collection/Detail/23?dep=U',sourceName:'南宋龙泉窑莲瓣碗 · 台北故宫'},
  bridge: {name:'虹桥',icon:'bridge',category:'建筑',subtitle:'飞虹一道，水陆相逢',use:'桥上行人车马交织，桥下船只顺流往来。一道飞虹，连起繁华街市与悠悠汴水。',craft:'成排巨木交错架起无柱木拱，使船只从桥下通过。虹桥的结构与舟车往来，是画卷最生动的段落之一。',scene:'横跨汴河的那道木拱桥。',source:'https://www.dpm.org.cn/study_detail/100191.html',sourceName:'虹桥专题研究 · 故宫博物院'},
  willow: {name:'柳树',icon:'tree',category:'风物',subtitle:'柳色沿河，春到汴京',use:'枝条临水，行人在树下歇脚。河岸与屋舍之间的树木，让繁忙的街市也有了舒展的空隙。',craft:'画家用细密线条勾写枝干，以疏密变化表现树形。此处“柳树”为画中树形辨识，不作植物学鉴定。',scene:'在河岸边，寻找垂下的枝条。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  shop: {name:'街铺',icon:'shop',category:'商业',subtitle:'门前买卖，屋里烟火',use:'一间间临街铺面，装着汴京的日常。招牌、柜台与往来顾客，让无声的画卷有了市声。',craft:'画家用界画技法描绘屋宇，以清晰的屋顶、梁柱与门窗组织街巷。铺面的具体营生须结合招牌辨认。',scene:'沿着城里街道，寻找敞开的铺面。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  gate: {name:'城楼',icon:'gate',category:'建筑',subtitle:'一道城门，内外人间',use:'行旅与货物由此进出。高大的城楼，将郊野的路与城里的街连接在一起。',craft:'城台之上立门楼，屋顶、梁柱与砖石层层分明。画中细致的建筑描绘，为理解宋代城市提供了线索。',scene:'画卷城郭一段，寻找最高的门楼。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  mast: {name:'桅杆',icon:'mast',category:'交通',subtitle:'一杆立起，借风远行',use:'桅杆支起风帆，舟船借风前行。靠岸或过桥时，船工还要留意桅杆与桥面的高低。',craft:'留意船上的长木杆，以及牵拉支撑的绳索。画卷把船体与岸边人群一同细绘，留下了水运生活的片段。',scene:'泊船之上，一根长木杆直指天空。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  rope: {name:'缆绳',icon:'rope',category:'器具',subtitle:'一绳系岸，舟泊人安',use:'舟行时牵引，停泊时系岸。盘起的缆绳，是船工手边少不了的日常。',craft:'纤维搓合成绳，使用后盘绕收拢。画中可见一大盘绳索垂挂在篷下，具体纤维材质无法凭画面确认。',scene:'船篷旁，找一大盘垂挂的绳索。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  canopy: {name:'舟篷',icon:'canopy',category:'交通',subtitle:'一篷风雨，半舱日常',use:'弧形的船篷为人货遮蔽日晒风雨。行船靠岸，一方小小的篷下空间，也承载着生活。',craft:'画中舟篷层叠拱起，轮廓随船身延展。可看见结构分节，覆盖材料则不宜仅凭画面断定。',scene:'后排泊船上，寻找弧形的篷顶。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  camel: {name:'骆驼',icon:'camel',category:'交通',subtitle:'驼铃入城，远路来客',use:'驮着货物的骆驼缓缓穿行。水路之外，陆路的行旅也把远方带到繁忙城门。',craft:'画中双峰骆驼负重而行，轮廓与周围马匹不同。它提示我们：汴京的生活，也与更远的商路相连。',scene:'城门左侧，留意负重而行的双峰身影。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  pole: {name:'货担',icon:'pole',category:'商业',subtitle:'一肩挑起，市井生计',use:'扁担挑着两端货物，随商贩穿行。窄街与人流之间，一肩挑起的便是生计。',craft:'两端悬挂篮筐，将重量分置肩头两侧。留意人物的肩、长杆与篮筐，便能辨认这件街头运输器具。',scene:'城门右侧街头，找肩挑两筐的行人。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  flatbridge: {name:'平桥',icon:'flatbridge',category:'建筑',subtitle:'桥过流水，路接人间',use:'一座低平的小桥，让街巷越过水道。桥上行人往来，桥下流水自去。',craft:'笔直的桥面与两侧栏杆构成清晰轮廓。它与虹桥的木拱形态不同，也是画中水陆相接的一处细节。',scene:'城郭画段下方，寻找带栏杆的平直小桥。',source:SOURCE,sourceName:'清明上河图 · 故宫博物院'},
  basket: {name:'编篮',icon:'basket',category:'器具',subtitle:'纵横细篾，盛起日常',use:'一只编篮，可以盛货，也可以盛花。轻便的器具随着小贩与行人，把生活带进街市。',craft:'编织器以细条材料交错成形。南宋李嵩《花篮图》细绘编织纹理，可作宋代生活器物的延伸欣赏。',scene:'留意商贩身边的篮筐。',source:'https://www.dpm.org.cn/collection/paint/230007.html',sourceName:'李嵩花篮图 · 故宫博物院'}
};
// 点位和画卷世界均使用原始图像像素，避免在显示与点击之间混入缩图比例。
export const chapters = [
  {name:'虹桥春市',ordinal:'第一景',numeral:'壹',subtitle:'人来船往，皆是生活',center:.487,items:[
    {id:'hat',x:17380,y:1376,r:47}, {id:'umbrella',x:18790,y:941,r:95},
    {id:'cart',x:18175,y:1390,r:90}, {id:'wine',x:17660,y:1195,r:70},
    {id:'boat',x:19920,y:535,r:260}, {id:'bowl',x:18532,y:654,r:54}
  ]},
  {name:'汴河舟楫',ordinal:'第二景',numeral:'贰',subtitle:'一河碧水，千帆日常',center:.645,items:[
    {id:'boat',x:24410,y:1048,r:150},{id:'mast',x:24183,y:611,r:90},
    {id:'rope',x:24937,y:925,r:65},{id:'canopy',x:25772,y:698,r:140}
  ]},
  {name:'城郭烟火',ordinal:'第三景',numeral:'叁',subtitle:'街巷深处，烟火寻常',center:.195,items:[
    {id:'gate',x:6949,y:428,r:240},{id:'camel',x:6015,y:1135,r:130},
    {id:'pole',x:8337,y:1362,r:85},{id:'flatbridge',x:8765,y:1545,r:220}
  ]}
];
