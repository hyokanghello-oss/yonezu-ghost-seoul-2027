// Label recordings only. The artist's official video in songs.js takes priority.
// id, alternate full audio, LRCLIB ID, duration in seconds
const matchedMedia=new Map([
 ["01","",11926614,173],
 ["02","Vc3vuOaiejU",66342,289],
 ["03","XuTIkXPCKQY",65824,265],
 ["04","CVe_AuaoQJk",65587,195],
 ["05","zOkIe3RcTCs",11929499,208],
 ["06","",12493241,305],
 ["07","",2610226,211],
 ["08","DKIweDC0LKk",956140,181],
 ["09","3sNbBPsADnA",11851711,202],
 ["10","",66025,219],
 ["11","EcgekHwsBgA",24888115,227],
 ["12","3NNhrqHZqlI",3991645,256],
 ["13","zuO2fClon98",24390392,236],
 ["14","H04556CgbEk",5770194,234],
 ["15","bnI7M7eVV9I",1319675,245],
 ["16","dgN0JbJfzFA",37790422,198],
 ["17","tpnu2s-Agjg",16888889,176],
 ["18","r530C3tcLx4",1491465,239],
 ["19","NMA_isZYsYQ",11929490,194],
 ["20","Cb0JZhdmjtg",24766576,152],
 ["23","YBMVdtDeK18",36443296,248],
 ["24","",29632450,227],
 ["11b","ypDhjuBc45I",8998251,289],
 ["17b","qwJyInkd_l8",65633,230]
].map(([id,audio,lrc,duration])=>[id,{audio,lrc,duration}]));
const releases={'01':'hvZe_uu_u9A','06':'8v4i6YwpEFY','07':'5r365k5-lA8','24':'BKcz6sxHX2A'};
// start/end refer to the official video. songTime is the approximate clock
// of the corresponding studio recording at the start of the excerpt.
const clips={
 '01':{video:'HKMP-WQI9qQ',start:357,end:373,songTime:45.6},
 '06':{video:'HKMP-WQI9qQ',start:173,end:192,songTime:93.8},
 '08':{video:'HKMP-WQI9qQ',start:102,end:121,songTime:50.7},
 '10':{video:'AQUYyW-eAQg',start:145,end:164,songTime:116.3},
 '24':{video:'yb_RfvQIhaQ',start:0,end:9,songTime:69.5}
};
// Positive values delay LRC lines to account for the video introduction.
const videoIntro={'Uh6dkL1M9DM':8,'DdF-u3fe5pg':14,'1s84rIhPuhk':1,'-tKVN2mAKRI':2.5,'M-Eyhjkepy0':7,'-wb2PAx6aEs':2,'YjPMupS1Lg4':6.5,'l2jvIuTp534':1};
