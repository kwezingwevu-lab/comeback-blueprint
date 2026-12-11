/* EXDEMO seed movements (11 Dec 2026): the reference set that fixes the pose contract. Key = exercise id at the gym, "home:"+id at home. */
(function(){var E=window.EXDEMO=window.EXDEMO||{map:{}};
function put(keys,spec){String(keys).split(",").forEach(function(k){E.map[k.trim()]=spec;});}
E.put=put;
var BAR_HOLD={c:[.34,-.07,-.1]};
put("ga1",{name:"Barbell Back Squat",note:"Shown: the barbell back squat",from:"top",view:38,planted:["aL","aR"],m:["quads","glutes"],m2:["hamstrings","lower back","core"],
  props:[{t:"bar",on:"traps"}],cues:{down:"Sit down and back",up:"Drive up"},
  keys:[{root:[0,.96,0],lean:6,f:[.2,.08,0],k:[.3,0,1],h:BAR_HOLD,e:[.2,-1,-.4]},
        {root:[0,.47,-.24],lean:40,f:[.2,.08,0],k:[.3,0,1],h:BAR_HOLD,e:[.2,-1,-.4]}]});
put("pa1",{name:"Barbell Bench Press",from:"top",view:55,m:["chest"],m2:["front delts","triceps"],
  props:[{t:"slab",a:[0,.45,-.82],b:[0,.45,.38]},{t:"bar",on:"hands"}],cues:{down:"Lower to mid-chest",up:"Press"},
  keys:[{root:[0,.56,.25],lean:-90,f:[.26,.08,.74],h:[.29,1.14,-.24],e:[1,-.3,-.8]},
        {root:[0,.56,.25],lean:-90,f:[.26,.08,.74],h:[.29,.73,-.13],e:[1,-.3,-.8]}]});
put("gb1",{name:"Deadlift",note:"Shown: the conventional deadlift",from:"bottom",view:40,planted:["aL","aR"],m:["hamstrings","glutes","lower back"],m2:["quads","traps","forearms","lats"],
  props:[{t:"bar",on:"hands",plates:.225}],cues:{up:"Push the floor away",down:"Hinge it down"},
  keys:[{root:[0,.96,0],lean:2,f:[.14,.08,0],k:[.1,.03,1],fd:[0,0,1],h:{fk:[10,7,6]}},
        {root:[0,.62,-.33],lean:68,f:[.14,.08,0],k:[.1,.93,.37],fd:[0,0,1],h:{fk:[68,7,6]}}]});
put("lb6",{name:"Strict Curl",from:"bottom",view:30,m:["biceps"],m2:["forearms"],props:[{t:"db",on:"hands"}],cues:{up:"Curl",down:"Lower slowly"},
  keys:[{root:[0,.96,0],lean:2,f:[.13,.08,0],h:{fk:[8,6,138]}},{root:[0,.96,0],lean:2,f:[.13,.08,0],h:{fk:[0,6,8]}}]});
put("pa6",{name:"Dumbbell Lateral Raise",from:"bottom",view:20,m:["side delts"],m2:["traps"],props:[{t:"db",on:"hands",ax:[0,0,1],r:.04}],cues:{up:"Raise to shoulder height",down:"Lower slowly"},
  keys:[{root:[0,.96,-.03],lean:13,f:[.13,.08,0],h:{fk:[10,84,14]}},{root:[0,.96,-.03],lean:13,f:[.13,.08,0],h:{fk:[-6,8,12]}}]});
put("pb7",{name:"Deep Push-Up",note:"Shown: the deep push-up",from:"top",view:60,planted:["hL","hR"],m:["chest"],m2:["triceps","front delts","core"],props:[{t:"mat",z0:-1.2,z1:.7}],cues:{down:"Lower the chest",up:"Press"},
  keys:[{root:[0,.46,-.108],lean:71,f:[.1,.2,-.95],fd:[0,-1,.15],h:[.27,.04,.4],e:[.6,-.6,-1],nod:-25},
        {root:[0,.21,-.065],lean:89,f:[.1,.2,-.95],fd:[0,-1,.15],h:[.27,.04,.4],e:[.6,-.6,-1],nod:-25}]});
})();
