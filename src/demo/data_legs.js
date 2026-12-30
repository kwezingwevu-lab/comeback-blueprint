/* EXDEMO legs, calves and abs (11 Dec 2026): gym ga2-ga8, gb2-gb9, la9, lb9, x5, x6 and every home version in this set. */
(function(){var E=window.EXDEMO=window.EXDEMO||{map:{}};
function put(keys,spec){String(keys).split(",").forEach(function(k){E.map[k.trim()]=spec;});}
if(!E.put)E.put=put;
var HANG=function(F){return {fk:[F,7,8]};};      /* an arm hanging from the shoulder; F = the trunk's lean keeps it plumb */

/* ---- ga2 Romanian Deadlift: bar slides down the thighs, hips go back, legs stay almost straight ---- */
put("ga2",{name:"Romanian Deadlift",from:"top",view:50,planted:["aL","aR"],m:["hamstrings","glutes"],m2:["lower back","forearms","traps"],
  props:[{t:"bar",on:"hands",plates:.2}],cues:{down:"Hips back, bar down the legs",up:"Drive the hips forward"},
  keys:[{root:[0,.95,0],lean:2,f:[.14,.08,0],k:[.1,.03,1],fd:[0,0,1],h:{fk:[10,7,6]}},
        {root:[0,.9,-.32],lean:75,f:[.14,.08,0],k:[.1,.97,.26],fd:[0,0,1],h:{fk:[61,7,6]}}],
  mid:{root:[0,.925,-.16],lean:38,f:[.14,.08,0],k:[.1,.62,.79],fd:[0,0,1],h:{fk:[25,7,6]}}});

/* ---- ga3 Leg Press: reclined on a back pad, plate moves with the feet ---- */
var LP_PROPS=[{t:"slab",a:[0,.3,-.1],b:[0,.96,-.9],w:.36,legs:0},{t:"slab",a:[0,.28,.2],b:[0,.28,-.1],w:.36,legs:0},
  {t:"rail",a:[.34,.12,-.2],b:[.34,1.3,.8],r:.02},{t:"rail",a:[-.34,.12,-.2],b:[-.34,1.3,.8],r:.02},
  {t:"plate",on:"feet",n:[0,.72,.69],w:.62,h:.4,off:.13}];
put("ga3",{name:"Leg Press",from:"top",view:78,planted:["hL","hR"],m:["quads","glutes"],m2:["hamstrings","adductors"],
  props:LP_PROPS,cues:{down:"Knees toward your chest",up:"Press, no hard lockout"},
  keys:[{root:[0,.42,0],lean:-52,f:[.22,1.0,.6],h:[.3,.5,.08],e:"out"},
        {root:[0,.42,0],lean:-52,f:[.22,.78,.33],h:[.3,.5,.08],e:"out"}]});

/* ---- ga4 Walking Lunge (shown in place, left then right) ---- */
put("ga4",{name:"Walking Lunge",from:"top",view:70,alt:true,note:"Shown: one lunge each side in place; in the set you step forward each rep",m:["quads","glutes"],m2:["hamstrings","core","adductors"],
  props:[{t:"db",on:"hands",ax:[0,0,1],r:.05}],cues:{down:"Long stride, back knee drops",up:"Push through the front heel"},
  keys:[{root:[0,.96,0],lean:3,ball:true,fL:[.1,.08,.02],fR:[-.1,.08,-.02],h:HANG(3),e:"back"},
        {root:[0,.55,.34],lean:6,ball:true,fL:[.1,.08,.8],fR:[-.1,.24,-.2],kL:"fwd",kR:"down",h:HANG(6),e:"back"}]});

/* ---- ga5 Leg Extension: seat, back pad, shin pad bar at the ankles ---- */
var SEAT=[{t:"slab",a:[0,.5,-.14],b:[0,.5,.4],w:.36},{t:"slab",a:[0,.56,-.18],b:[0,1.4,-.32],w:.34,legs:0}];
put("ga5",{name:"Leg Extension",from:"bottom",view:80,planted:["hL","hR"],m:["quads"],m2:[],
  props:SEAT.concat([{t:"bar",on:"feet",ax:[1,0,0],len:.36,plates:0}]),cues:{up:"Straighten fully, squeeze",down:"Lower slowly"},
  keys:[{root:[0,.62,0],lean:-8,h:[.3,.62,.12],e:"out",f:{fk:[88,0,4]}},
        {root:[0,.62,0],lean:-8,h:[.3,.62,.12],e:"out",f:{fk:[88,0,92]}}]});

/* ---- ga6 Seated Leg Curl ---- */
put("ga6",{name:"Seated Leg Curl",from:"bottom",view:80,planted:["hL","hR"],m:["hamstrings"],m2:["calves"],
  props:SEAT.concat([{t:"bar",on:"feet",ax:[1,0,0],len:.36,plates:0},{t:"rail",a:[-.22,.77,.22],b:[.22,.77,.22],r:.035}]),cues:{up:"Curl heels down and under",down:"Return to the stretch"},
  keys:[{root:[0,.62,0],lean:-8,h:[.3,.62,.12],e:"out",f:{fk:[88,0,112]}},
        {root:[0,.62,0],lean:-8,h:[.3,.62,.12],e:"out",f:{fk:[88,0,8]}}]});

/* ---- ga7 Standing Calf Raise (machine: shoulder pad, platform edge) ---- */
var CALF_UP=[{t:"rail",a:[.32,0,-.3],b:[.32,2.0,-.3],r:.02},{t:"rail",a:[-.32,0,-.3],b:[-.32,2.0,-.3],r:.02}];
put("ga7",{name:"Standing Calf Raise",from:"top",view:40,m:["calves"],m2:[],
  props:CALF_UP.concat([{t:"slab",a:[0,.09,.02],b:[0,.09,.5],w:.5,legs:0},{t:"bag",on:"traps",ax:[1,0,0],len:.62,r:.055}]),cues:{down:"Heels down, deep stretch",up:"Rise onto your toes",bottom:"Pause 2 s",top:"Squeeze"},
  keys:[{root:[0,1.165,0],fd:[0,-.95,.3],f:[.12,.29,0],h:{c:[.29,.0,.02]},e:"down"},
        {root:[0,.925,0],fd:[0,.19,.98],f:[.12,.05,-.02],h:{c:[.29,.0,.02]},e:"down"}]});

/* ---- ga8 45 degree Back Extension: hips on an incline pad, ankles pinned, finish in one straight line at about 45 degrees ---- */
put("ga8",{name:"45\u00b0 Back Extension",from:"top",view:78,planted:["aL","aR"],m:["lower back","glutes","hamstrings"],m2:["core"],
  props:[{t:"slab",a:[0,.68,-.09],b:[0,1.08,.31],w:.34},{t:"bar",on:"feet",ax:[1,0,0],len:.4,plates:0},
    {t:"rail",a:[.2,.68,-.09],b:[.2,.34,-.63],r:.02},{t:"rail",a:[-.2,.68,-.09],b:[-.2,.34,-.63],r:.02},{t:"rail",a:[.2,.34,-.63],b:[.2,0,-.75],r:.02},{t:"rail",a:[-.2,.34,-.63],b:[-.2,0,-.75],r:.02},{t:"rail",a:[.2,.68,-.09],b:[.2,0,.05],r:.02},{t:"rail",a:[-.2,.68,-.09],b:[-.2,0,.05],r:.02}],cues:{down:"Round down slowly",up:"Squeeze to one straight line"},
  keys:[{root:[0,.95,0],lean:45,f:[.1,.34,-.63],k:[0,.7,.7],h:{c:[.1,-.04,.14]},e:"outdown"},
        {root:[0,.95,0],lean:118,curl:22,f:[.1,.34,-.63],k:[0,.7,.7],h:{c:[.1,-.04,.14]},e:"outdown"}]});

/* ---- gb2 Bulgarian Split Squat: left leg works, right foot on a bench behind ---- */
var BSS_BENCH={t:"slab",a:[0,.45,-.4],b:[0,.45,-1.2],w:.3};
put("gb2",{name:"Bulgarian Split Squat",from:"top",view:65,planted:["aL"],note:"Shown: left leg working",m:["quads","glutes"],m2:["hamstrings","adductors","core"],
  props:[BSS_BENCH,{t:"db",on:"hands",ax:[0,0,1],r:.05}],cues:{down:"Straight down, back knee near the floor",up:"Drive up through the front heel"},
  keys:[{root:[0,.86,.1],lean:2,fL:[.12,.08,.52],fR:[-.1,.5,-.5],kL:"fwd",kR:"down",pfR:60,h:HANG(2),e:"back"},
        {root:[0,.52,.12],lean:12,fL:[.12,.08,.52],fR:[-.1,.5,-.5],kL:"fwd",kR:"down",pfR:60,h:HANG(12),e:"back"}]});

/* ---- gb3 Hip Thrust: upper back on a bench, padded bar across the hips ---- */
put("gb3",{name:"Hip Thrust",from:"bottom",view:62,planted:["aL","aR"],m:["glutes"],m2:["hamstrings","quads","adductors"],
  props:[{t:"slab",a:[0,.45,-.36],b:[0,.45,-1.1],w:.34},{t:"bar",on:"hips",len:1.5,plates:.17}],cues:{up:"Drive through the heels, squeeze 2 s",down:"Lower the hips"},
  keys:[{root:[0,.57,0],lean:-87,nod:18,f:[.12,.08,.46],h:{p:[.36,0,.14]},e:"out"},
        {root:[0,.29,0],lean:-58,nod:18,f:[.12,.08,.46],h:{p:[.36,0,.14]},e:"out"}]});

/* ---- gb4 Lying Leg Curl and home med-ball curl ---- */
put("gb4",{name:"Lying Leg Curl",from:"bottom",view:75,planted:["hL","hR"],m:["hamstrings"],m2:["calves"],
  props:[{t:"slab",a:[0,.45,.85],b:[0,.45,-.52],w:.3},{t:"bar",on:"feet",ax:[1,0,0],len:.32,plates:0}],cues:{up:"Heels to your glutes, squeeze",down:"Lower to a full stretch"},
  keys:[{root:[0,.57,0],lean:90,nod:-25,h:[.27,.52,.95],e:"out",f:{fk:[0,0,118]}},
        {root:[0,.57,0],lean:90,nod:-25,h:[.27,.52,.95],e:"out",f:{fk:[0,0,5]}}]});
var MBC={name:"Med-Ball Hamstring Curl",from:"bottom",view:70,planted:["hL","hR"],m:["hamstrings"],m2:["glutes","calves"],
  props:[{t:"mat",z0:-1.1,z1:1.3},{t:"ball",on:"feet",r:.1}],cues:{up:"Curl the ball in",down:"Slowly back out"},
  keys:[{root:[0,.38,0],lean:-119,nod:10,h:[.26,.05,-.2],e:"out",f:[.1,.2,.36]},
        {root:[0,.38,0],lean:-119,nod:10,h:[.26,.05,-.2],e:"out",f:[.1,.2,.84]}]};
put("home:ga6,home:gb4",MBC);

/* ---- gb5 Hack Squat (shown) ---- */
put("gb5",{name:"Hack Squat",from:"top",view:78,note:"Shown: hack squat",planted:["aL","aR"],m:["quads"],m2:["glutes","adductors"],
  props:[{t:"slab",a:[0,.4,.38],b:[0,1.54,-.41],w:.36,legs:0},{t:"slab",a:[0,.02,0],b:[0,.02,.7],w:.6,legs:0},
         {t:"rail",a:[.3,.1,.52],b:[.3,1.6,-.5],r:.02},{t:"rail",a:[-.3,.1,.52],b:[-.3,1.6,-.5],r:.02}],cues:{down:"Deep, keep the tension",up:"Press up, soft lockout"},
  keys:[{root:[0,.92,.18],lean:-35,f:[.14,.08,.46],k:[.1,-.57,.82],h:{p:[.3,.05,.03]},e:"out"},
        {root:[0,.64,.374],lean:-35,f:[.14,.08,.46],k:[.1,-.57,.82],h:{p:[.3,.05,.03]},e:"out"}]});

/* ---- calves: standing (machine, dumbbells, single leg at home) and seated ---- */
put("la9,x5",{name:"Standing Calf Raise",from:"top",view:40,note:"Shown: dumbbells on a platform; the machine moves the same way",m:["calves"],m2:[],
  props:[{t:"slab",a:[0,.09,.02],b:[0,.09,.5],w:.5,legs:0},{t:"db",on:"hands",ax:[0,0,1],r:.05}],cues:{down:"Heels down, 2 s stretch",up:"Drive up and squeeze",bottom:"Pause",top:"Squeeze"},
  keys:[{root:[0,1.165,0],fd:[0,-.95,.3],f:[.12,.29,0],h:{fk:[0,7,8]},e:"back"},
        {root:[0,.925,0],fd:[0,.19,.98],f:[.12,.05,-.02],h:{fk:[0,7,8]},e:"back"}]});
var SCR_LEG={name:"Single-Leg Calf Raise (15 kg)",from:"top",view:40,m:["calves"],m2:[],
  props:[{t:"db",on:"handL",ax:[0,0,1],r:.05}],cues:{down:"Lower slowly",up:"Rise and pause",bottom:"Stretch",top:"Pause at the top"},
  keys:[{root:[0,1.07,0],lean:0,fd:[0,-.96,.28],fL:[.1,.2,0],fR:[-.1,.45,-.3],kR:"fwd",hL:HANG(0),hR:{fk:[0,12,10]},e:"back"},
        {root:[0,.955,0],lean:0,fd:[0,-.38,.93],fL:[.1,.08,0],fR:[-.1,.45,-.3],kR:"fwd",hL:HANG(0),hR:{fk:[0,12,10]},e:"back"}]};
put("home:ga7,home:la9,home:x5",SCR_LEG);

/* seated calf raise: machine with a knee pad, and the bench and dumbbell version */
function seatedCalf(name,props,view){return {name:name,from:"top",view:view,m:["calves"],m2:[],props:props,cues:{down:"Heels down, 2 s stretch",up:"Rise and squeeze",bottom:"Pause",top:"Squeeze"},
  keys:[{root:[0,.57,-.3],lean:0,fd:[0,-.52,.85],f:[.1,.2,.2],h:{p:[.12,.1,.33]},e:"back"},
        {root:[0,.57,-.3],lean:0,fd:[0,.19,.98],f:[.1,.05,.2],h:{p:[.12,.0,.33]},e:"back"}]};}
put("gb6",seatedCalf("Seated Calf Raise",[{t:"slab",a:[0,.45,-.55],b:[0,.45,-.08],w:.34},{t:"slab",a:[0,.09,.23],b:[0,.09,.7],w:.5,legs:0},
  {t:"bag",on:"knees",ax:[1,0,0],len:.42,r:.055},{t:"rail",a:[.3,0,.55],b:[.3,1.0,.55],r:.02},{t:"rail",a:[-.3,0,.55],b:[-.3,1.0,.55],r:.02}],40));
put("lb9",seatedCalf("Seated Calf Raise",[{t:"slab",a:[0,.45,-.55],b:[0,.45,-.08],w:.34},{t:"slab",a:[0,.09,.23],b:[0,.09,.7],w:.5,legs:0},
  {t:"db",on:"knees",ax:[1,0,0],r:.055}],40));
E.map.lb9.note="Shown: one dumbbell across the knees; the machine moves the same way";

/* ---- gb7 Weighted Cable Crunch (shown): kneeling, rope behind the head, ribs to hips ---- */
var KNEEL_LEGS={fL:[.1,.1,-.44],fR:[-.1,.1,-.44],kL:"downfwd",kR:"downfwd"};
function kneelKeys(a,b){var o=[a,b];o.forEach(function(k){for(var q in KNEEL_LEGS)k[q]=KNEEL_LEGS[q];});return o;}
put("gb7",{name:"Weighted Cable Crunch",from:"bottom",view:68,note:"Shown: cable crunch",planted:["aL","aR"],m:["abs"],m2:["obliques","core"],
  props:[{t:"mat",z0:-.8,z1:.9},{t:"rail",a:[0,0,.62],b:[0,2.12,.62],r:.035},{t:"cable",from:[0,2.1,.62],to:"hands1"}],cues:{up:"Crunch ribs to hips",down:"Stretch back up slowly"},
  keys:kneelKeys({root:[0,.5,0],lean:44,curl:46,nod:20,h:{c:[.1,.15,.05]},e:"down"},
                 {root:[0,.5,0],lean:-4,curl:0,nod:0,h:{c:[.1,.15,.05]},e:"down"})});

/* ---- gb8 / home:gb8 Nordic hamstring curl (eccentric) ---- */
function nordic(name,props){return {name:name,from:"top",view:70,planted:["aL","aR"],m:["hamstrings"],m2:["glutes","calves"],props:props,cues:{down:"Lower as slowly as you can",up:"Catch, push back to the top"},
  keys:[{root:[0,.55,0],lean:0,nod:0,fL:[.1,.14,-.44],fR:[-.1,.14,-.44],kL:"downfwd",kR:"downfwd",h:{c:[.1,-.1,.2]},e:"down"},
        {root:[0,.23,.428],lean:72,nod:-30,fL:[.1,.14,-.44],fR:[-.1,.14,-.44],kL:"downfwd",kR:"downfwd",h:{c:[.25,-.04,.28]},e:"down"}]};}
put("gb8",nordic("Nordic Hamstring Curl",[{t:"mat",z0:-.8,z1:1.4},{t:"rail",a:[-.35,.24,-.46],b:[.35,.24,-.46],r:.03},{t:"rail",a:[-.35,0,-.46],b:[-.35,.24,-.46],r:.025},{t:"rail",a:[.35,0,-.46],b:[.35,.24,-.46],r:.025}]));
put("home:gb8",nordic("Nordic Curl (heels under the power bag)",[{t:"mat",z0:-.8,z1:1.4},{t:"bag",on:[0,.25,-.46],ax:[1,0,0],len:.55,r:.1}]));

/* ---- gb9 Tibialis Raise: back to a wall, heels down, toes up ---- */
put("gb9",{name:"Tibialis Raise",from:"bottom",view:50,note:"Shown: bodyweight, back against a wall",m:["tibialis"],m2:[],
  props:[{t:"slab",a:[0,0,-.25],b:[0,1.9,-.25],w:.9,legs:0}],cues:{up:"Toes as high as they go",top:"Hold a beat",down:"Lower slowly"},
  keys:[{root:[0,.85,-.1],lean:0,fd:[0,.66,.75],f:[.1,.08,.3],k:[.1,0,1],h:{fk:[0,10,6]}},
        {root:[0,.85,-.1],lean:0,fd:[0,-.1,.99],f:[.1,.08,.3],k:[.1,0,1],h:{fk:[0,10,6]}}]});
/* seated, heels down, a 5 kg dumbbell across the toes */
put("home:gb9",{name:"Seated Tibialis Raise (5 kg)",from:"bottom",view:58,planted:["aL","aR"],m:["tibialis"],m2:[],
  props:[{t:"mat",z0:-.7,z1:.9},{t:"bag",on:[0,.12,-.15],ax:[1,0,0],len:.55,r:.12},{t:"db",on:"toes",ax:[1,0,0],r:.04}],cues:{up:"Toes up, hold a beat",down:"Lower slowly"},
  keys:[{root:[0,.38,-.15],lean:-12,fd:[0,.66,.75],f:[.1,.08,.32],h:{p:[.16,.05,.26]},e:"out"},
        {root:[0,.38,-.15],lean:-12,fd:[0,-.1,.99],f:[.1,.08,.32],h:{p:[.16,.05,.26]},e:"out"}]});

/* ---- x6 Hanging Knee Raise (shown) ---- */
put("x6",{name:"Hanging Knee Raise",from:"bottom",view:70,note:"Shown: hanging knee raise",planted:["hL","hR"],m:["abs"],m2:["obliques","forearms","core"],
  props:[{t:"rail",a:[-.5,2.14,0],b:[.5,2.14,0],r:.022},{t:"rail",a:[-.5,0,-.05],b:[-.5,2.14,-.05],r:.02},{t:"rail",a:[.5,0,-.05],b:[.5,2.14,-.05],r:.02}],cues:{up:"Knees to your chest, no swing",down:"Lower under control"},
  keys:[{root:[0,1.06,-.04],lean:-14,curl:34,h:[.24,2.14,0],e:"out",f:{fk:[150,4,128]}},
        {root:[0,1.04,0],lean:0,curl:0,h:[.24,2.14,0],e:"out",f:{fk:[0,3,6]}}]});

/* ---- ab roller, kneeling (gym has none: home gb7 and x6) ---- */
var ROLL={name:"Ab-Roller Rollout",from:"top",view:72,note:"Shown: ab-roller rollout",planted:["aL","aR"],m:["abs"],m2:["lats","core","front delts"],
  props:[{t:"mat",z0:-.8,z1:1.7},{t:"roller"}],cues:{down:"Roll out, ribs down",up:"Pull back in, brace"},
  keys:[{root:[0,.5,-.05],lean:68,nod:-20,fL:[.1,.1,-.48],fR:[-.1,.1,-.48],kL:"downfwd",kR:"downfwd",h:[.1,.09,.5],e:"back"},
        {root:[0,.27,.36],lean:80,nod:-35,fL:[.1,.1,-.48],fR:[-.1,.1,-.48],kL:"downfwd",kR:"downfwd",h:[.1,.09,1.38],e:"back"}]};
put("home:gb7,home:x6",ROLL);

/* ---- home squats, hinges, lunges and bridges ---- */
var BAG_HUG={t:"bag",on:"chest",ax:[1,0,0],len:.5,r:.1};
put("home:ga1",{name:"Bear-Hug Bag Squat",from:"top",view:40,planted:["aL","aR"],note:"Shown: the bag squat; the 15 kg goblet set follows it",m:["quads","glutes"],m2:["hamstrings","lower back","core"],
  props:[BAG_HUG],cues:{down:"Sit down, bag tight to the chest",up:"Drive up"},
  keys:[{root:[0,.96,0],lean:4,f:[.2,.08,0],k:[.3,0,1],h:{c:[.2,-.03,.2]},e:[.4,-1,.3]},
        {root:[0,.48,-.22],lean:34,f:[.2,.08,0],k:[.3,0,1],h:{c:[.2,-.03,.2]},e:[.4,-1,.3]}]});
put("home:ga2",{name:"DB Romanian Deadlift (2×15 kg)",from:"top",view:50,planted:["aL","aR"],m:["hamstrings","glutes"],m2:["lower back","forearms","traps"],
  props:[{t:"db",on:"hands",ax:[0,0,1],r:.05}],cues:{down:"Hips back, 4 s into the stretch",up:"Drive the hips forward"},
  keys:[{root:[0,.95,0],lean:2,f:[.14,.08,0],k:[.1,.03,1],fd:[0,0,1],h:{fk:[10,7,6]}},
        {root:[0,.9,-.32],lean:75,f:[.14,.08,0],k:[.1,.97,.26],fd:[0,0,1],h:{fk:[61,7,6]}}],
  mid:{root:[0,.925,-.16],lean:38,f:[.14,.08,0],k:[.1,.62,.79],fd:[0,0,1],h:{fk:[25,7,6]}}});
put("home:ga8",{name:"Power-Bag Good Morning (20 kg)",from:"top",view:50,planted:["aL","aR"],m:["hamstrings","glutes","lower back"],m2:["core"],
  props:[{t:"bag",on:"traps",ax:[1,0,0],len:.58,r:.09}],cues:{down:"Soft knees, hinge back",up:"Squeeze the hips forward"},
  keys:[{root:[0,.95,0],lean:2,f:[.14,.08,0],k:[.1,.03,1],h:{c:[.32,.0,-.08]},e:"down"},
        {root:[0,.78,-.3],lean:68,f:[.14,.08,0],k:[.1,.93,.37],h:{c:[.32,.0,-.08]},e:"down"}]});
put("home:gb1",{name:"Power-Bag Deadlift",from:"bottom",view:40,planted:["aL","aR"],note:"Shown: power-bag deadlift",m:["hamstrings","glutes","lower back"],m2:["quads","traps","forearms","lats"],
  props:[{t:"bag",on:"hands",ax:[1,0,0],len:.55,r:.1}],cues:{up:"Push the floor away",down:"Hinge it down"},
  keys:[{root:[0,.96,0],lean:2,f:[.14,.08,0],k:[.1,.03,1],fd:[0,0,1],h:{fk:[17,7,6]}},
        {root:[0,.62,-.33],lean:68,f:[.14,.08,0],k:[.1,.93,.37],fd:[0,0,1],h:{fk:[72,7,6]}}]});
put("home:ga3,home:gb2",{name:"Bulgarian Split Squat (rear foot on the bag)",from:"top",view:65,planted:["aL"],note:"Shown: left leg working",m:["quads","glutes"],m2:["hamstrings","adductors","core"],
  props:[{t:"bag",on:[0,.12,-.62],ax:[1,0,0],len:.55,r:.12},{t:"db",on:"hands",ax:[0,0,1],r:.05}],cues:{down:"Straight down, deep stretch",up:"Drive up through the front heel"},
  keys:[{root:[0,.86,.1],lean:2,fL:[.12,.08,.52],fR:[-.1,.27,-.5],kL:"fwd",kR:"down",pfR:60,h:HANG(2),e:"back"},
        {root:[0,.52,.12],lean:12,fL:[.12,.08,.52],fR:[-.1,.27,-.5],kL:"fwd",kR:"down",pfR:60,h:HANG(12),e:"back"}]});
put("home:ga4",{name:"Reverse Lunge (2×15 kg)",from:"top",view:70,alt:true,note:"Shown: left leg stays forward, then the right",m:["quads","glutes"],m2:["hamstrings","core","adductors"],
  props:[{t:"db",on:"hands",ax:[0,0,1],r:.05}],cues:{down:"Step back, knee to the floor",up:"Drive through the front heel"},
  keys:[{root:[0,.96,0],lean:3,ball:true,fL:[.1,.08,0],fR:[-.1,.08,0],h:HANG(3),e:"back"},
        {root:[0,.56,-.3],lean:8,ball:true,fL:[.1,.08,0],fR:[-.1,.24,-.8],kL:"fwd",kR:"down",h:HANG(8),e:"back"}]});
put("home:ga5",{name:"Short-Stride 1.5-Rep Split Squat",from:"top",view:68,note:"Shown: left leg forward; swap legs for the second set",m:["quads"],m2:["glutes","adductors"],
  props:[{t:"mat",z0:-1,z1:1}],cues:{down:"Knee travels over the toe",up:"Drive up, no props"},
  keys:[{root:[0,.88,0],lean:2,ball:true,fL:[.1,.08,.4],fR:[-.1,.22,-.38],kL:"fwd",kR:"down",h:{p:[.28,.04,.02]},e:"out"},
        {root:[0,.52,.05],lean:4,ball:true,fL:[.1,.08,.4],fR:[-.1,.25,-.45],kL:"fwd",kR:"down",h:{p:[.28,.04,.02]},e:"out"}]});
put("home:gb3",{name:"Single-Leg Glute Bridge (+bag on hips)",from:"bottom",view:68,planted:["aL","hL","hR"],note:"Shown: left foot down, right leg straight",m:["glutes"],m2:["hamstrings","core"],
  props:[{t:"mat",z0:-1,z1:1.4},{t:"bag",on:"hips",ax:[1,0,0],len:.5,r:.09}],cues:{up:"Drive up, squeeze 2 s",down:"Lower the hips"},
  keys:[{root:[0,.4,0],lean:-123,nod:10,fL:[.1,.08,.44],fR:[-.1,.64,.86],kR:"up",h:[.26,.05,-.1],e:"out"},
        {root:[0,.2,0],lean:-100,nod:10,fL:[.1,.08,.44],fR:[-.1,.42,.86],kR:"up",h:[.26,.05,-.1],e:"out"}]});
put("home:gb5",{name:"1.5-Rep Goblet Squat (15 kg)",from:"top",view:40,planted:["aL","aR"],note:"Shown: one full rep; the extra half is the bottom-to-halfway pulse",m:["quads"],m2:["glutes","adductors","core"],
  props:[{t:"db",on:"chest",ax:[0,1,0],r:.055}],cues:{down:"Deep, chest tall",up:"Drive up"},
  keys:[{root:[0,.96,0],lean:4,f:[.2,.08,0],k:[.3,0,1],h:{c:[.06,-.08,.16]},e:"down"},
        {root:[0,.48,-.2],lean:30,f:[.2,.08,0],k:[.3,0,1],h:{c:[.06,-.08,.16]},e:"down"}]});
function seatedBag(name){return {name:name,from:"top",view:55,m:["calves"],m2:[],
  props:[{t:"mat",z0:-.8,z1:.9},{t:"bag",on:[0,.12,-.2],ax:[1,0,0],len:.55,r:.12},{t:"db",on:"hands",ax:[1,0,0],r:.05}],cues:{down:"Heels down, 2 s pause",up:"Rise and squeeze",bottom:"Pause",top:"Squeeze"},
  keys:[{root:[0,.36,-.2],lean:2,ball:true,f:[.1,.2,.28],h:[.2,.62,.16],e:"back"},
        {root:[0,.36,-.2],lean:2,ball:true,f:[.1,.05,.28],h:[.17,.5,.22],e:"back"}]};}
put("home:gb6,home:lb9",seatedBag("Seated Calf Raise (sit on the bag, DBs on knees)"));
})();
