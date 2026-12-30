/* EXDEMO push set: chest, shoulders, triceps (11 Dec 2026). */
(function(){var E=window.EXDEMO=window.EXDEMO||{map:{}};
function put(keys,spec){String(keys).split(",").forEach(function(k){E.map[k.trim()]=spec;});}
if(!E.put)E.put=put;
function P(o,base){var r={},k;for(k in base)r[k]=base[k];for(k in o)r[k]=o[k];return r;}
var STAND={root:[0,.96,0],lean:0,f:[.13,.08,0]};

/* ---------- standing overhead press (gym) ---------- */
var OHP_E=[.1,-1,.6];
put("pa2,pb1",{name:"Standing Overhead Press",from:"top",view:40,planted:["aL","aR"],m:["front delts","side delts"],m2:["triceps","upper chest","core"],
  props:[{t:"bar",on:"hands",plates:.18}],cues:{down:"Lower to the collarbone",up:"Press to lockout"},
  keys:[P({h:[.26,1.98,0],e:OHP_E},STAND),P({h:[.26,1.44,.15],e:OHP_E},STAND)],
  mid:P({h:[.26,1.72,.17],e:OHP_E},STAND)});
/* ---------- floor Z-press (home): sit on the mat, legs long, strict ---------- */
var Z={root:[0,.11,0],lean:0,f:[.15,.09,.86],k:[0,1,0]};
put("home:pa2,home:pb1,home:pb4,home:ua3",{name:"Floor Z-Press (2 x 15 kg)",from:"top",view:40,planted:["aL","aR"],m:["front delts","side delts"],m2:["triceps","core","upper chest"],
  props:[{t:"mat",z0:-.7,z1:1.2},{t:"db",on:"hands"}],cues:{down:"Lower to the shoulders",up:"Press, no lean"},
  keys:[P({h:[.2,1.17,.02],e:[.3,-1,.1]},Z),P({h:[.3,.66,.1],e:[.3,-1,.1]},Z)]});

/* ---------- weighted dip, chest lean ---------- */
var DK={lean:33,k:[0,-.5,1]};
put("pa3",{name:"Weighted Dip (Chest Lean)",from:"top",view:50,m:["chest"],m2:["triceps","front delts"],note:"Shown: bodyweight; add a belt once it is easy",
  props:[{t:"rail",a:[.22,1.1,-.5],b:[.22,1.1,.5],r:.022},{t:"rail",a:[-.22,1.1,-.5],b:[-.22,1.1,.5],r:.022},{t:"rail",a:[.22,0,.5],b:[.22,1.1,.5],r:.02},{t:"rail",a:[-.22,0,.5],b:[-.22,1.1,.5],r:.02}],
  cues:{down:"Lean and lower to a deep stretch",up:"Press up"},
  keys:[P({root:[0,1.279,-.267],f:[.06,.66,-.58],h:[.22,1.1,0],e:[.3,-.2,-1]},DK),P({root:[0,.969,-.017],f:[.06,.38,-.5],h:[.22,1.1,0],e:[.3,-.2,-1]},DK)]});

/* ---------- incline bench, 30 degrees ---------- */
var INCL=[{t:"slab",a:[0,.42,-.05],b:[0,.42,.55],w:.3},{t:"slab",a:[0,.43,-.06],b:[0,.83,-.75],w:.3}];
var INC={root:[0,.53,0],lean:-60,f:[.26,.08,.58],k:[.2,0,1]},IE=[1,-.3,-.8];
put("pa4",{name:"Incline Dumbbell Press",from:"top",view:55,m:["upper chest"],m2:["front delts","triceps"],props:INCL.concat([{t:"db",on:"hands"}]),
  cues:{down:"Lower to a stretch",up:"Press and bring together"},
  keys:[P({h:[.22,1.34,-.4],e:IE},INC),P({h:[.34,.88,-.36],e:IE},INC)]});
put("pb2,ua1",{name:"Incline Barbell Bench Press",from:"top",view:55,m:["upper chest"],m2:["front delts","triceps"],props:INCL.concat([{t:"bar",on:"hands"}]),
  cues:{down:"Lower to the upper chest",up:"Press up powerfully"},
  keys:[P({h:[.29,1.34,-.4],e:IE},INC),P({h:[.29,.91,-.38],e:IE},INC)]});

/* ---------- machine chest press: upright back pad, handles at mid-chest height ---------- */
var SEAT={root:[0,.56,0],lean:0,f:[.17,.08,.52]};
put("pb3",{name:"Machine Chest Press",from:"top",view:50,m:["chest"],m2:["front delts","triceps"],note:"Machine drawn as a pad, seat and lever arms",
  props:[{t:"slab",a:[0,.45,-.14],b:[0,.45,.42],w:.4,legs:0},{t:"rail",a:[0,0,-.05],b:[0,.45,-.05],r:.03},{t:"slab",a:[0,.6,-.15],b:[0,1.5,-.15],w:.42,legs:0},{t:"rail",a:[0,0,-.22],b:[0,1.55,-.22],r:.03},
    {t:"cable",from:[.55,1.0,-.2],to:"handL"},{t:"cable",from:[-.55,1.0,-.2],to:"handR"},{t:"db",on:"hands",ax:[0,0,1],r:.03}],
  cues:{down:"Back slowly to a stretch",up:"Press nearly straight"},
  keys:[P({h:[.22,1.0,.55],e:[1,-.4,-.4]},SEAT),P({h:[.3,1.0,.1],e:[1,-.4,-.4]},SEAT)]});

/* ---------- seated dumbbell shoulder press ---------- */
var BENCHUP=[{t:"slab",a:[0,.45,-.14],b:[0,.45,.4],w:.4,legs:0},{t:"rail",a:[0,0,-.05],b:[0,.45,-.05],r:.03},{t:"slab",a:[0,.5,-.15],b:[0,1.5,-.15],w:.34,legs:0},{t:"rail",a:[0,0,-.22],b:[0,1.5,-.22],r:.03}];
put("pb4,ua3",{name:"Seated Dumbbell Shoulder Press",from:"top",view:45,m:["front delts","side delts"],m2:["triceps","upper chest"],props:BENCHUP.concat([{t:"db",on:"hands"}]),
  cues:{down:"Lower to just below the shoulders",up:"Press overhead"},
  keys:[P({h:[.2,1.62,0],e:[.3,-1,.05]},SEAT),P({h:[.32,1.08,.02],e:[.3,-1,.05]},SEAT)]});

/* ---------- cable fly (stretch) ---------- */
var FLY={root:[0,.93,0],lean:8,fL:[.13,.08,.22],fR:[-.13,.08,-.2]};
put("pa5",{name:"Cable Fly (Stretch)",from:"top",view:50,planted:["aL","aR"],m:["chest"],m2:["front delts"],
  props:[{t:"cable",from:[.95,1.5,-.1],to:"handL"},{t:"cable",from:[-.95,1.5,-.1],to:"handR"}],cues:{down:"Open wide to the stretch",up:"Hug the arc together"},
  keys:[P({h:{fk:[93,-4,25,90]}},FLY),P({h:{fk:[93,98,14,90]}},FLY)]});
/* ---------- floor fly (home) ---------- */
var FL={root:[0,.11,.25],lean:-90,f:[.2,.08,.66]};
put("home:pa5",{name:"DB Floor Fly (5-15 kg)",from:"top",view:50,planted:["aL","aR"],m:["chest"],m2:["front delts"],props:[{t:"mat",z0:-.8,z1:1},{t:"db",on:"hands",ax:[0,0,1],r:.04}],
  cues:{down:"Open wide, hover off the floor",up:"Hug the arc together"},
  keys:[P({h:{fk:[90,-4,20,90]}},FL),P({h:{fk:[90,86,10,90]}},FL)]});

/* ---------- overhead triceps extension: rope on a low cable (gym), one dumbbell (home) ---------- */
var OH={root:[0,.92,0],lean:6,fL:[.1,.08,.26],fR:[-.1,.08,-.25],e:[.3,1,.5]};
var OHK=[P({h:[.05,2,.03]},OH),P({h:[.05,1.62,-.2]},OH)],OHM=P({h:[.05,1.9,-.16]},OH);
put("pa7,x4",{name:"Overhead Triceps Extension (rope, low cable)",from:"top",view:50,planted:["aL","aR"],m:["triceps"],m2:["core"],note:"Shown: rope on a low cable",
  props:[{t:"cable",from:[0,.25,-.62],to:"hands1"}],cues:{down:"Lower to a deep stretch",up:"Extend to lockout"},keys:OHK,mid:OHM});
var OHH={root:[0,.96,0],lean:0,f:[.13,.08,0],e:[.3,1,.5]};
put("home:pa7,home:ua7,home:x4",{name:"Two-Hand DB Overhead Extension (15 kg)",from:"top",view:50,planted:["aL","aR"],m:["triceps"],m2:["core"],
  props:[{t:"db",on:"handL",ax:[0,1,0],r:.06}],cues:{down:"Lower behind the head",up:"Extend to lockout"},
  keys:[P({h:[.04,2,.03]},OHH),P({h:[.04,1.62,-.2]},OHH)],mid:P({h:[.04,1.9,-.16]},OHH)});

/* ---------- lateral raise: dumbbell (same as the seed's pa6), cable, 21s ---------- */
var LR_T={root:[0,.96,-.03],lean:13,f:[.13,.08,0],h:{fk:[10,84,14]}},LR_B={root:[0,.96,-.03],lean:13,f:[.13,.08,0],h:{fk:[-6,8,12]}};
put("ua5,x2",{name:"Dumbbell Lateral Raise",from:"bottom",view:20,m:["side delts"],m2:["traps"],props:[{t:"db",on:"hands",ax:[0,0,1],r:.04}],cues:{up:"Raise to shoulder height",down:"Lower slowly"},keys:[LR_T,LR_B]});
put("home:pb5",{name:"5 kg Lateral-Raise 21s",from:"bottom",view:20,m:["side delts"],m2:["traps"],note:"Shown: one full rep; the 21s are 7 bottom-half, 7 top-half, 7 full",
  props:[{t:"db",on:"hands",ax:[0,0,1],r:.035}],cues:{up:"Raise to shoulder height",down:"Lower slowly"},keys:[LR_T,LR_B]});
var CL={root:[0,.96,0],lean:4,f:[.13,.08,0],hR:[-.27,.95,.02],eR:"out"};
put("pb5",{name:"Cable Lateral Raise",from:"bottom",view:25,planted:["aL","aR"],m:["side delts"],m2:["traps"],note:"Shown: left hand working, right hand on the hip",
  props:[{t:"cable",from:[-.6,.2,.25],to:"handL"}],cues:{up:"Raise to shoulder height",down:"Lower slowly"},
  keys:[P({hL:{fk:[12,84,14]}},CL),P({hL:{fk:[12,-8,12]}},CL)]});

/* ---------- rope triceps pushdown ---------- */
var PD={root:[0,.96,0],lean:8,f:[.13,.08,0]};
put("pb6,ua7",{name:"Rope Triceps Pushdown",from:"top",view:50,planted:["aL","aR"],m:["triceps"],m2:["forearms"],
  props:[{t:"rail",a:[-.3,2.1,.45],b:[.3,2.1,.45],r:.02},{t:"cable",from:[0,2.1,.45],to:"hands1"}],cues:{down:"Back up slowly, elbows pinned",up:"Push down and spread the rope"},
  keys:[P({h:{fk:[10,14,4]}},PD),P({h:{fk:[4,6,112]}},PD)]});
/* ---------- kickback (home) ---------- */
var KB={root:[0,.88,-.32],lean:58,f:[.14,.08,0],hR:[-.14,.68,-.1],eR:"out"};
put("home:pb6",{name:"DB Kickback",from:"top",view:70,planted:["aL","aR"],m:["triceps"],m2:["rear delts"],note:"Shown: the kickback, left arm (the overhead extension is the second half of the superset)",
  props:[{t:"db",on:"handL",ax:[0,0,1],r:.04}],cues:{down:"Bend the elbow, upper arm still",up:"Squeeze at lockout"},
  keys:[P({hL:{fk:[-10,5,5]}},KB),P({hL:{fk:[0,5,90]}},KB)]});

/* ---------- floor presses (home) ---------- */
var FP={root:[0,.11,.25],lean:-90,f:[.2,.08,.66]};
put("home:pa1",{name:"DB Floor Squeeze Press (2 x 15 kg)",from:"top",view:55,planted:["aL","aR"],m:["chest"],m2:["front delts","triceps"],props:[{t:"mat",z0:-.8,z1:1},{t:"db",on:"hands",ax:[0,0,1]}],
  cues:{down:"Lower slowly, bells pressed together",up:"Press and squeeze"},
  keys:[P({h:[.07,.68,-.27],e:[1,0,-.3]},FP),P({h:[.12,.34,-.2],e:[1,0,-.3]},FP)]});
put("home:pb3",{name:"DB Floor Press, dead-stop",from:"top",view:55,planted:["aL","aR"],m:["chest"],m2:["front delts","triceps"],props:[{t:"mat",z0:-.8,z1:1},{t:"db",on:"hands",ax:[0,0,1]}],
  cues:{down:"Lower until the elbows rest",bottom:"Pause",up:"Explode up"},
  keys:[P({h:{fk:[90,10,6,0]}},FP),P({h:{fk:[0,60,90,0]}},FP)]});

/* ---------- push-up family (home) ---------- */
var PU={fd:[0,-1,.15],h:[.27,.07,.4],e:[.6,-.6,-1],nod:-25};
var BAG=[{t:"mat",z0:-1.3,z1:.7},{t:"bag",on:[0,.11,-.9],ax:[1,0,0],len:.5,r:.11}];
put("home:pa4",{name:"Feet-Elevated Push-Up (feet on the power bag)",from:"top",view:60,planted:["hL","hR"],m:["upper chest"],m2:["front delts","triceps","core"],props:BAG,
  cues:{down:"Lower for three seconds",up:"Press"},
  keys:[P({root:[0,.537,-.082],lean:80,f:[.1,.4,-.95],h:[.27,.04,.4]},PU),P({root:[0,.216,-.084],lean:99,f:[.1,.4,-.95],h:[.27,.04,.4]},PU)]});
put("home:pb2,home:ua1",{name:"Deficit Push-Up, feet on the power bag",from:"top",view:60,planted:["hL","hR"],m:["upper chest"],m2:["front delts","triceps","core"],props:BAG.concat([{t:"db",on:"hands",ax:[0,0,1],r:.05}]),
  cues:{down:"Lower slowly, chest below the handles",up:"Press"},
  keys:[P({root:[0,.537,-.082],lean:80,f:[.1,.4,-.95]},PU),P({root:[0,.216,-.084],lean:99,f:[.1,.4,-.95]},PU)]});
put("home:pa3",{name:"Deficit Push-Up, power bag on back",from:"top",view:60,planted:["hL","hR"],m:["chest"],m2:["triceps","front delts","core"],props:[{t:"mat",z0:-1.2,z1:.7},{t:"db",on:"hands",ax:[0,0,1],r:.05},{t:"bag",on:"back",ax:[0,0,1],len:.45,r:.09}],
  cues:{down:"Lower the chest below the handles",up:"Press"},
  keys:[P({root:[0,.49,-.108],lean:71,f:[.1,.2,-.95]},PU),P({root:[0,.135,-.065],lean:89.5,f:[.1,.2,-.95]},PU)]});
})();
