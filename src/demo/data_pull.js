/* EXDEMO pull set (11 Dec 2026): back, biceps, rear delts, traps. Keys: gym ids and "home:"+id. */
(function(){var E=window.EXDEMO=window.EXDEMO||{map:{}};
function put(keys,spec){String(keys).split(",").forEach(function(k){E.map[k.trim()]=spec;});}
if(!E.put)E.put=put;
function copy(s,over){var o={},k;for(k in s)o[k]=s[k];for(k in over)o[k]=over[k];return o;}
var SEEDCURL=E.map["lb6"];/* the seed's strict standing curl, kept for the home versions */

/* ---- barbell row, bag row ---- */
var ROWST={root:[0,.9,-.25],lean:50,f:[.14,.08,0],k:[.1,.77,.64],nod:-18,e:"back"};
function rowKeys(hTop,hBot){return [copy(ROWST,{h:hTop}),copy(ROWST,{h:hBot})];}
put("la1",{name:"Barbell Row",note:"Shown: the barbell row",from:"bottom",view:55,planted:["aL","aR"],m:["lats","mid back"],m2:["rear delts","biceps","lower back","upper back"],
  props:[{t:"bar",on:"hands",plates:.2}],cues:{up:"Pull to your belly",down:"Lower under control",top:"Squeeze"},keys:rowKeys([.25,.93,0],[.25,.65,.15])});
put("home:la1",{name:"Power-Bag Row",from:"bottom",view:55,planted:["aL","aR"],m:["lats","mid back"],m2:["rear delts","biceps","lower back","upper back"],
  props:[{t:"bag",on:"hands",ax:[1,0,0],len:.5,r:.1}],cues:{up:"Row to your ribs",down:"Lower slowly",top:"Squeeze"},keys:rowKeys([.2,.96,.03],[.2,.65,.15])});

/* ---- pull-up (pulldown is the alternative) ---- */
var BARZ=.12,PULLP=[{t:"rail",a:[-.62,2.15,BARZ],b:[.62,2.15,BARZ],r:.02},{t:"rail",a:[-.62,0,BARZ],b:[-.62,2.15,BARZ],r:.02},{t:"rail",a:[.62,0,BARZ],b:[.62,2.15,BARZ],r:.02}];
put("la2,ua2,lb1",{name:"Pull-Up",from:"bottom",view:150,m:["lats"],m2:["biceps","mid back","rear delts","forearms"],note:"Shown: pull-up (bodyweight; add the belt weight as programmed)",
  props:PULLP,cues:{up:"Elbows down to your hips",down:"Lower to a full hang",top:"Chest to the bar"},
  keys:[{root:[0,1.45,.135],lean:-15,f:[.1,.7,-.22],pf:30,h:[.28,2.15,BARZ],e:[.15,-1,.35],nod:-12},
        {root:[0,1.065,.12],lean:-3,f:[.09,.3,-.05],pf:30,h:[.28,2.15,BARZ],e:[.15,-1,.35]}]});

/* ---- floor pullovers (home) ---- */
var PULLDB={t:"bar",on:"hands",len:.4,plates:.07,ax:[1,0,0]};
function floorPull(Fup,Fdown,Bup,Bdown){var base={root:[0,.125,0],lean:-90,f:[.15,.08,.46]};
  return [copy(base,{h:{fk:[Fup,-14,Bup]}}),copy(base,{h:{fk:[Fdown,-14,Bdown]}})];}
put("home:la2,home:lb1,home:ua2",{name:"Dumbbell Pullover",from:"bottom",view:55,m:["lats"],m2:["chest","triceps","core"],props:[PULLDB,{t:"mat",z0:-1.3,z1:.8}],
  note:"Shown: the pullover; the bag row follows",cues:{up:"Arc it back over your chest",down:"Lower behind your head",bottom:"Feel the stretch"},keys:floorPull(90,162,10,16)});
put("home:la4,home:lb4",{name:"Light Dumbbell Pullover",from:"bottom",view:55,m:["lats"],m2:["chest","triceps","core"],props:[PULLDB,{t:"mat",z0:-1.3,z1:.8}],
  cues:{up:"Arc it back over your chest",down:"Lower behind your head",bottom:"Feel the stretch"},keys:floorPull(90,165,4,4)});

/* ---- cable straight-arm pullover / pulldown ---- */
var SAP={root:[0,.95,-.02],lean:12,f:[.13,.08,0],nod:-8};
put("la4,lb4",{name:"Straight-Arm Cable Pulldown",from:"bottom",view:60,planted:["aL","aR"],m:["lats"],m2:["triceps","core"],
  props:[{t:"cable",from:[0,2.25,.95],to:"hands1"},{t:"bar",on:"hands",len:.5,plates:0}],cues:{up:"Sweep it down to your thighs",down:"Let it rise to a full stretch",bottom:"Stretch"},
  keys:[copy(SAP,{h:{fk:[22,6,8]}}),copy(SAP,{h:{fk:[150,6,8]}})]});

/* ---- chest-supported row (incline pad, dumbbells) ---- */
var CSR={root:[0,.724,-.36],lean:45,f:[.13,.08,-.94],nod:-15,e:"back"};
put("la3",{name:"Chest-Supported Row",from:"bottom",view:60,planted:["aL","aR"],m:["mid back","lats"],m2:["rear delts","biceps","upper back"],
  note:"Shown: dumbbells on an incline pad",props:[{t:"slab",a:[0,.703,-.198],b:[0,1.07,.17],w:.3},{t:"db",on:"hands",ax:[0,0,1]}],
  cues:{up:"Pull your elbows up and back",down:"Lower to a full stretch",top:"Squeeze your shoulder blades"},
  keys:[copy(CSR,{h:[.25,.9,-.25]}),copy(CSR,{h:[.2,.5,-.01]})]});

/* ---- single-arm row, hand and knee on the bench (gym) ---- */
var SAB={root:[0,.93,-.08],lean:80,nod:-28,fL:[.1,.52,-.5],fR:[-.3,.08,-.05],hL:[.12,.45,.43],e:"back"};
put("lb3",{name:"Single-Arm Dumbbell Row",from:"bottom",view:70,m:["lats","mid back"],m2:["rear delts","biceps","lower back"],
  note:"Shown: right arm rowing, left hand and knee on the bench",props:[{t:"slab",a:[0,.45,-.6],b:[0,.45,.65],w:.36},{t:"db",on:"handR",ax:[0,0,1]}],
  cues:{up:"Row it to your hip",down:"Lower to a full stretch",top:"Squeeze"},
  keys:[copy(SAB,{hR:[-.2,.95,.12]}),copy(SAB,{hR:[-.22,.5,.43]})]});

/* ---- single-arm row, hand on your own knee (home) ---- */
var SAK={root:[0,.82,-.2],lean:58,nod:-25,fL:[.22,.08,.0],fR:[-.22,.08,0],e:"back"};
put("home:la3,home:lb3",{name:"Single-Arm Dumbbell Row",from:"bottom",view:60,planted:["aL","aR"],m:["lats","mid back"],m2:["rear delts","biceps","lower back"],
  note:"Shown: right arm rowing, left hand braced on your knee",props:[{t:"db",on:"handR",ax:[0,0,1]}],
  cues:{up:"Row it to your hip",down:"Lower to a full stretch",top:"Squeeze"},
  keys:[copy(SAK,{hL:[.17,.64,.04],eL:"outback",hR:[-.22,.9,.02]}),copy(SAK,{hL:[.17,.64,.04],eL:"outback",hR:[-.22,.5,.3]})]});

/* ---- rear-delt fly: bent over with dumbbells (gym), prone on the mat (home) ---- */
var BOF={root:[0,.84,-.24],lean:50,f:[.14,.08,0],nod:-18};
put("la5",{name:"Bent-Over Rear-Delt Fly",from:"bottom",view:40,planted:["aL","aR"],m:["rear delts"],m2:["upper back","mid back","traps"],
  note:"Shown: bent over with dumbbells",props:[{t:"db",on:"hands",ax:[0,0,1],r:.04}],cues:{up:"Lead with your elbows",down:"Lower under control",top:"Squeeze your shoulder blades"},
  keys:[copy(BOF,{h:{fk:[50,88,14]}}),copy(BOF,{h:{fk:[50,6,14]}})]});
var PRONE={root:[0,.125,0],lean:90,nod:-22,f:[.1,.1,-.88],k:"back"},WIDE={t:"slab",a:[0,.01,-1.15],b:[0,.01,1.0],w:1.4,col:"#182033",bias:-.6,legs:0};
put("home:la5",{name:"Prone Rear-Delt Fly",from:"bottom",view:35,m:["rear delts"],m2:["upper back","mid back","traps"],props:[WIDE,{t:"db",on:"hands",ax:[0,0,1],r:.04}],
  cues:{up:"Raise out wide",down:"Lower slowly",top:"Squeeze for 2 seconds"},
  keys:[copy(PRONE,{h:{fk:[-90,52,10]}}),copy(PRONE,{h:{fk:[-90,92,10]}})]});
/* ---- prone Y-raise ---- */
var YR={name:"Prone Y-Raise",from:"bottom",view:35,m:["lower traps"],m2:["rear delts","mid back","upper back"],props:[WIDE,{t:"db",on:"hands",ax:[0,0,1],r:.04}],
  cues:{up:"Blades down and back, raise",down:"Lower slowly",top:"Hold for 1 second"},
  keys:[copy(PRONE,{h:{fk:[218,44,8]}}),copy(PRONE,{h:{fk:[182,44,8]}})]};
put("lb8,home:lb8",YR);
put("home:lb5",copy(YR,{note:"Shown: the Y-raise; the rear fly follows"}));

put("home:x1",{name:"Prone Y-T-W",from:"top",view:35,m:["rear delts","lower traps"],m2:["mid back","upper back"],props:[WIDE,{t:"db",on:"hands",ax:[0,0,1],r:.04}],
  cues:{down:"Sweep through the T to the W",up:"Back out through the T to the Y",bottom:"Squeeze",top:"Hold the Y"},
  keys:[copy(PRONE,{h:{fk:[218,44,8,0]}}),copy(PRONE,{h:{fk:[285,72,100,180]}})],mid:copy(PRONE,{h:{fk:[250,76,8,0]}})});

/* ---- face pull (cable rope) ---- */
var FPS={root:[0,.96,0],lean:0,f:[.13,.08,0],nod:0};
put("lb5,x1",{name:"Face Pull",from:"bottom",view:40,planted:["aL","aR"],m:["rear delts","upper back"],m2:["traps","mid back","lower traps"],
  props:[{t:"cable",from:[0,1.62,1.45],to:"hands"}],cues:{up:"Pull to your forehead, elbows high",down:"Return slowly",top:"Squeeze your shoulder blades"},
  keys:[copy(FPS,{h:[.2,1.62,.14],e:"out"}),copy(FPS,{h:[.09,1.55,.54],e:"out"})]});

/* ---- biceps ---- */
var PRE={root:[0,.56,0],lean:15,f:[.15,.08,.4],nod:5};
put("lb6",{name:"Preacher Curl",from:"bottom",view:75,m:["biceps"],m2:["forearms"],note:"Shown: preacher curl",
  props:[{t:"slab",a:[0,.83,.22],b:[0,.6,.42],w:.5,legs:0},{t:"rail",a:[0,0,.6],b:[0,.6,.42],r:.02},{t:"slab",a:[0,.44,-.3],b:[0,.44,.12],w:.3},{t:"bar",on:"hands",len:.55,plates:0}],
  cues:{up:"Curl up, elbows on the pad",down:"Lower slowly",top:"Squeeze hard"},
  keys:[copy(PRE,{h:{fk:[55,4,125]}}),copy(PRE,{h:{fk:[55,4,6]}})]});

/* incline dumbbell curl (gym) */
var INC={root:[0,.52,0],lean:-40,f:[.2,.08,.5],nod:0};
put("la6,x3",{name:"Incline Dumbbell Curl",from:"bottom",view:80,m:["biceps"],m2:["forearms","front delts"],
  props:[{t:"slab",a:[0,.4,-.06],b:[0,1.09,-.65],w:.3},{t:"slab",a:[0,.43,-.1],b:[0,.43,.4],w:.3},{t:"db",on:"hands"}],
  cues:{up:"Curl, upper arms still",down:"Lower to a full stretch",top:"Squeeze"},
  keys:[copy(INC,{h:{fk:[-40,5,140]}}),copy(INC,{h:{fk:[-40,5,6]}})]});
/* floor incline curl (home): sitting on the mat, upper back against the upright bag */
var FIC={root:[0,.115,0],lean:-42,f:[.1,.09,.87],k:"up",fd:[0,1,.35],nod:0};
put("home:la6,home:x3",{name:"Floor Incline Curl",from:"bottom",view:80,m:["biceps"],m2:["forearms","front delts"],
  props:[{t:"mat",z0:-.9,z1:1.3},{t:"bag",on:[0,.275,-.47],ax:[0,1,0],len:.55,r:.1},{t:"db",on:"hands"}],
  cues:{up:"Curl, upper arms still",down:"Lower to a full stretch",top:"Squeeze"},
  keys:[copy(FIC,{h:{fk:[-42,5,140]}}),copy(FIC,{h:{fk:[-42,5,58]}})]});
/* hammer curl */
put("la7",{name:"Hammer Curl",from:"bottom",view:30,planted:["aL","aR"],m:["biceps","forearms"],props:[{t:"db",on:"hands",ax:[0,0,1],r:.04}],
  cues:{up:"Curl, palms facing in",down:"Lower slowly"},
  keys:[{root:[0,.96,0],lean:2,f:[.13,.08,0],h:{fk:[8,6,138]}},{root:[0,.96,0],lean:2,f:[.13,.08,0],h:{fk:[0,6,8]}}]});

/* ---- shrugs ---- */
var SH={root:[0,.96,0],lean:0,f:[.13,.08,0]};
put("la8",{name:"Heavy Barbell Shrug",from:"bottom",view:35,planted:["aL","aR"],m:["traps"],m2:["forearms","upper back"],props:[{t:"bar",on:"hands",plates:.2}],
  cues:{up:"Shrug straight up to your ears",down:"Lower to a full stretch",top:"Hold for 1 second"},
  keys:[copy(SH,{shrug:.08,h:[.22,.94,.02],e:"back"}),copy(SH,{shrug:0,h:[.22,.86,.02],e:"back"})]});
put("home:la8",{name:"Heavy Dumbbell Shrug",from:"bottom",view:35,planted:["aL","aR"],m:["traps"],m2:["forearms","upper back"],props:[{t:"db",on:"hands",ax:[0,0,1],r:.06}],
  cues:{up:"Shrug straight up to your ears",down:"Lower to a full stretch",top:"Hold for 1 second"},
  keys:[copy(SH,{shrug:.08,h:[.24,.94,0],e:"back"}),copy(SH,{shrug:0,h:[.24,.86,0],e:"back"})]});

/* ---- seated cable row (gym), power-bag seated row (home) ---- */
var SCR={root:[0,.55,0],f:[.14,.08,.66],nod:-5};
put("lb2,ua4",{name:"Seated Cable Row",from:"bottom",view:60,planted:["aL","aR"],m:["mid back","lats"],m2:["rear delts","biceps","lower back","upper back"],
  props:[{t:"slab",a:[0,.43,-.22],b:[0,.43,.32],w:.3},{t:"slab",a:[0,.0,.9],b:[0,.34,.9],w:.5},{t:"cable",from:[0,.42,1.5],to:"hands1"},{t:"bar",on:"hands",len:.22,plates:0}],
  cues:{up:"Pull to your stomach, chest up",down:"Reach forward to a full stretch",top:"Squeeze your shoulder blades"},
  keys:[copy(SCR,{lean:4,h:[.09,.72,.12],e:"back"}),copy(SCR,{lean:24,h:[.09,.7,.68],e:"back"})]});
var SBR={root:[0,.115,0],f:[.1,.09,.87],k:"up",fd:[0,1,.35],nod:-5,planted:0};
put("home:lb2,home:ua4",{name:"Power-Bag Seated Row",from:"bottom",view:60,m:["mid back","lats"],m2:["rear delts","biceps","lower back","upper back"],
  props:[{t:"mat",z0:-.9,z1:1.3},{t:"bag",on:"hands",ax:[1,0,0],len:.5,r:.1}],
  cues:{up:"Row it to your navel, sit tall",down:"Reach forward, back straight",top:"Squeeze for 2 seconds"},
  keys:[copy(SBR,{lean:3,h:[.12,.3,.14],e:"back"}),copy(SBR,{lean:20,h:[.12,.4,.66],e:"back"})]});

/* ---- standing curls ---- */
var CL={root:[0,.96,0],lean:2,f:[.13,.08,0]};
put("home:lb6,home:ua6",copy(SEEDCURL,{name:"Strict Standing Curl"}));
put("ua6",{name:"EZ-Bar Curl",from:"bottom",view:30,planted:["aL","aR"],m:["biceps"],m2:["forearms"],note:"Shown: standing EZ-bar curl",props:[{t:"bar",on:"hands",len:.55,plates:0}],
  cues:{up:"Curl, elbows pinned",down:"Lower slowly",top:"Squeeze hard"},keys:[copy(CL,{h:{fk:[8,6,138]}}),copy(CL,{h:{fk:[0,6,8]}})]});
put("lb7",{name:"Reverse Curl",from:"bottom",view:30,planted:["aL","aR"],m:["forearms"],m2:["biceps"],note:"Shown: barbell, palms down",props:[{t:"bar",on:"hands",len:.55,plates:0}],
  cues:{up:"Curl, wrists firm",down:"Lower slowly"},keys:[copy(CL,{h:{fk:[8,6,128]}}),copy(CL,{h:{fk:[0,6,8]}})]});
put("home:lb7",{name:"Reverse-Grip Dumbbell Curl",from:"bottom",view:30,planted:["aL","aR"],m:["forearms"],m2:["biceps"],note:"Shown: palms facing down",props:[{t:"db",on:"hands"}],
  cues:{up:"Curl, wrists firm",down:"Lower slowly"},keys:[copy(CL,{h:{fk:[8,6,128]}}),copy(CL,{h:{fk:[0,6,8]}})]});

/*END*/})();
