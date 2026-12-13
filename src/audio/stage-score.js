// Ops-owned score profiles. Original Gerhana/Lumut cue identities are preserved.
const profiles=[
 [1,'Reruntuhan Lumut',38,'Lumut',790,480,7,'stone',[0,0,3,0,7,3,0,10]],
 [2,'Pelataran Gerhana',33,'Gerhana',260,490,1,'eclipse',[0,0,3,0,7,3,0,10]],
 [3,'Bengkel Bara',36,'Gerhana',625,270,2,'forge',[0,7,3,10,0,12,5,7]],
 [4,'Teras Embun',41,'Lumut',1070,1480,8,'dew',[0,7,5,0,12,9,5,7]],
 [5,'Gerbang Beku',31,'Lumut',1320,2120,9,'frost',[0,12,7,5,0,7,10,15]],
 [6,'Arsip Lentera',43,'Gerhana',470,700,4,'lantern',[0,4,7,11,12,7,4,2]],
 [7,'Dermaga Pasang',29,'Lumut',340,190,2,'tide',[0,0,7,2,0,5,10,2]],
 [8,'Taman Spora',34,'Lumut',710,1210,6,'spore',[0,3,8,10,0,3,5,8]],
 [9,'Pintu Angin',37,'Gerhana',1170,610,3,'wind',[0,5,9,12,2,7,10,5]],
 [10,'Sumur Kristal',40,'Lumut',1660,920,10,'crystal',[0,7,12,19,5,12,16,7]],
 [11,'Candi Akar',45,'Gerhana',200,450,4,'root',[0,3,5,7,0,3,10,5]],
 [12,'Bastion Fajar',48,'Gerhana',890,1530,5,'dawn',[0,4,7,12,9,7,4,11]],
];
export const STAGE_PROFILES=Object.freeze(Object.fromEntries(profiles.map(([id,name,root,cueStage,color,tail,q,identity,motif])=>[id,Object.freeze({
 id,name,root,cueStage,color,tail,q,identity,motif:Object.freeze(motif)
})])));
export const stageProfile=id=>STAGE_PROFILES[Number(id)]??STAGE_PROFILES[2];

export function scoreBeat({bed,rhythm,note,wash,voice}, profile, phase, beat, at, layer){
 if(phase==='Hasil')return;
 if(profile.id<=2){
  if(layer==='base')bed(at,beat,profile.cueStage,false,phase);
  if(layer==='pulse')rhythm(at,beat,profile.cueStage,phase);
  return;
 }
 const step=beat%8;
 if(layer==='base'){
  if(step===0||step===4){
   note(at,profile.root,1.88,.097,'sine',.24);
   note(at,profile.root+(profile.id%3===0?5:7),1.88,.032,'triangle',.36);
   wash(at,1.9,profile.color,profile.q,.078,.39,profile.tail);
  }
  if(step===(profile.id%3)+2)voice(at,.18,profile.color*.65,profile.color*.38,.025,'sine');
 }
 if(layer!=='pulse'||phase==='Lobi')return;
 note(at,profile.root+12+profile.motif[step],.39,.071,'triangle',.018);
 if(step%2===0)voice(at,.19,94,43,.095,'sine');
 if(phase==='Rage'){
  note(at,profile.root+24+profile.motif[(step+2)%8],.38,.038,'sawtooth',.035);
  wash(at,.21,profile.color+360,1.1,.043);
 }
}
