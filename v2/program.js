// Exercises and days. IDs are permanent: history is stored against them.
// [name, muscle, sets, low, high, restSeconds, step(kg, 0 = bodyweight), cable/machine, swaps, cue]
const EX = {
  dbbench:['DB bench press','Chest',4,6,10,150,2,0,['bbbench','pushupw','machpress'],'Shoulder blades back and down. Full stretch at the bottom.'],
  bbbench:['Barbell bench press','Chest',4,6,10,150,2.5,0,['dbbench','machpress'],'Feet planted, bar to lower chest.'],
  pushupw:['Weighted push-up','Chest',3,8,15,120,0,0,['dbbench','dips'],'Body straight, chest to the floor.'],
  machpress:['Machine chest press','Chest',3,8,12,120,2.5,1,['dbbench','pushupw'],'Seat so handles sit mid-chest.'],
  incline:['Incline DB press','Chest',4,6,10,150,2,0,['lowhigh','inclbb','machpress'],'Bench at about 30 degrees.'],
  inclbb:['Incline barbell press','Chest',4,6,10,150,2.5,0,['incline','lowhigh'],'Bar to upper chest.'],
  fly:['Cable chest fly','Chest',2,10,15,90,2.5,1,['dbfly','pushupd'],'Big stretch, soft elbows.'],
  dbfly:['DB fly','Chest',2,10,15,90,2,0,['fly','pushupd'],'Go slow on the way down.'],
  pushupd:['Deficit push-up','Chest',2,8,20,90,0,0,['fly','dbfly'],'Hands raised so the chest goes lower.'],
  lowhigh:['Low-to-high cable fly','Chest',2,10,15,90,2.5,1,['inclfly','fly'],'Finish with hands at eye height.'],
  inclfly:['Incline DB fly','Chest',2,10,15,90,2,0,['lowhigh','dbfly'],'Stretch, then squeeze.'],
  dips:['Dips','Chest',3,6,12,90,0,0,['machpress','pushupw','assdip'],'Lean forward slightly.'],
  assdip:['Assisted dip (number = help kg)','Chest',3,6,12,90,2,1,['dips','pushupw'],'Less help over time.'],
  pullup:['Pull-up','Back',4,4,10,120,0,0,['pulldown','invrow'],'Start from a dead hang.'],
  pulldown:['Lat pulldown','Back',3,8,12,90,5,1,['pullup','invrow'],'Elbows to your pockets.'],
  cabrow:['Seated cable row','Back',3,8,12,90,5,1,['dbrow','csrow'],'Chest up, pull to the belly.'],
  csrow:['Chest-supported DB row','Back',3,8,12,90,2,0,['cabrow','dbrow'],'No swinging.'],
  dbrow:['One-arm DB row','Back',3,8,12,90,2,0,['csrow','cabrow','invrow'],'Pull to the hip.'],
  invrow:['Inverted row','Back',3,8,15,90,0,0,['dbrow','cabrow'],'Body straight.'],
  ohext:['Overhead cable extension','Triceps',3,10,15,90,2.5,1,['dbohext','skull','pushdown'],'Deep stretch behind the head.'],
  dbohext:['DB overhead extension','Triceps',3,10,15,90,2,0,['ohext','skull'],'Elbows point up.'],
  skull:['Skull crusher','Triceps',3,8,12,90,2.5,0,['dbohext','ohext'],'Lower behind the forehead.'],
  pushdown:['Tricep pushdown','Triceps',2,10,15,90,2.5,1,['cgbench','ohext'],'Elbows pinned.'],
  cgbench:['Close-grip bench','Triceps',3,8,12,90,2.5,0,['pushdown','skull'],'Hands shoulder width.'],
  inclcurl:['Incline DB curl','Biceps',3,10,15,90,2,0,['cabcurl','bayes','bbcurl'],'Arms hang behind you.'],
  cabcurl:['Cable curl','Biceps',3,10,15,90,2.5,1,['inclcurl','bbcurl'],'No body swing.'],
  bayes:['Bayesian cable curl','Biceps',3,8,12,90,2,1,['inclcurl','cabcurl'],'Cable behind you, full stretch.'],
  bbcurl:['Barbell curl','Biceps',3,8,12,90,2.5,0,['cabcurl','hammer'],'Elbows by your sides.'],
  hammer:['Hammer curl','Biceps',3,8,12,90,2,0,['cabcurl','inclcurl'],'Thumbs up.'],
  latraise:['Lateral raise','Shoulders',3,12,15,60,1,0,['cablat'],'Lead with the elbows.'],
  cablat:['Cable lateral raise','Shoulders',3,12,15,60,1,1,['latraise'],'Smooth, no shrug.'],
  dbshoulder:['DB shoulder press','Shoulders',3,6,10,120,2,0,['latraise'],'Ribs down.'],
  jumps:['Box jumps','Jump',4,5,5,90,0,0,['squatjump','broad'],'Max effort every rep, land soft.'],
  squatjump:['Squat jumps','Jump',4,5,5,90,0,0,['jumps','broad'],'Jump as high as you can.'],
  appr:['Approach jumps','Jump',3,4,4,90,0,0,['broad','jumps'],'Full speed, full rest.'],
  broad:['Broad jumps','Jump',3,4,4,90,0,0,['appr','jumps'],'Stick the landing.'],
  squat:['Squat','Legs',3,6,8,150,5,0,['goblet','legpress'],'Deep as you can with a flat back.'],
  goblet:['Goblet squat','Legs',3,8,12,120,2,0,['squat','legpress'],'Elbows inside knees.'],
  legpress:['Leg press','Legs',3,8,12,120,10,1,['squat','goblet'],'Full range, no locking hard.'],
  rdl:['Romanian deadlift','Legs',3,8,10,120,5,0,['dbrdl','pullthru'],'Hips back, bar close.'],
  dbrdl:['DB Romanian deadlift','Legs',3,8,12,120,2,0,['rdl','pullthru'],'Feel the hamstrings.'],
  pullthru:['Cable pull-through','Legs',3,10,15,90,5,1,['dbrdl','rdl'],'Squeeze the glutes.'],
  split:['Split squat (each leg)','Legs',2,8,10,90,2,0,['stepup','lunge'],'Front foot flat.'],
  stepup:['Step-up (each leg)','Legs',2,8,10,90,2,0,['split','lunge'],'Drive through the top foot.'],
  lunge:['Reverse lunge (each leg)','Legs',2,8,10,90,2,0,['split','stepup'],'Long step back.'],
  thrust:['Hip thrust','Legs',3,8,12,120,5,0,['dbrdl','pullthru'],'Chin tucked, pause at the top.'],
  calf:['Calf raise','Legs',3,10,15,60,2,0,['legpress'],'Pause at the bottom.'],
  crunch:['Cable crunch','Abs',3,10,15,60,2.5,1,['knee','revcrunch'],'Plank to failure between sets.'],
  legraise:['Hanging leg raise','Abs',3,8,15,60,0,0,['knee','revcrunch','crunch'],'Plank to failure between sets.'],
  knee:['Hanging knee raise','Abs',3,10,15,60,0,0,['legraise','revcrunch'],'Plank to failure between sets.'],
  revcrunch:['Reverse crunch','Abs',3,10,20,60,0,0,['knee','crunch'],'Plank to failure between sets.']
};
// Order = priority. Short sessions cut from the bottom. A/B labels are supersets.
const DAYS = {
  chest:{name:'Chest heavy', list:[['dbbench'],['fly','A'],['csrow','A'],['ohext','B'],['inclcurl','B']]},
  legs:{name:'Legs, jump + abs', list:[['jumps'],['squat'],['rdl'],['split'],['legraise'],['calf']]},
  upper:{name:'Upper chest + back', list:[['incline'],['pullup','A'],['lowhigh','A'],['latraise','B'],['pushdown','B'],['hammer']]},
  arms:{name:'Chest, arms + jump', list:[['appr'],['dips','A'],['cabrow','A'],['ohext','B'],['cabcurl','B'],['legraise']]},
  partner:{name:'Partner glutes', list:[['thrust'],['dbrdl'],['split'],['pullthru'],['crunch']]}
};
const ROTATION = ['chest','legs','upper','arms'];
const TARGET = {Chest:15,Back:12,Triceps:12,Biceps:9,Shoulders:6,Legs:9,Abs:6,Jump:12};
// Starting weights from what was actually lifted (chat history). Missing = find it in week 1.
const START = {
  any:{dbbench:28,incline:22,dbshoulder:22,latraise:9,hammer:12},
  home:{pulldown:90,cabrow:84,bayes:24,pushdown:66,ohext:60,fly:60,cabcurl:60},
  revo:{machpress:52,assdip:12}
};
