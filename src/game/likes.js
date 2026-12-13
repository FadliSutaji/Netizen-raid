export const MILESTONES=[
 [100,'Percikan Pertama','#a4e9ff','spark'],[250,'Gema Arena','#cbadff','echo'],
 [500,'Sorak Pertama','#ffe59c','cheer'],[1000,'Tim Terbangun','#8eecc5','banner'],
 [5000,'Gema Persekutuan','#b5b8ff','runes'],[10000,'Cahaya Benteng','#85e3ff','aura'],
 [25000,'Langit Gerhana','#ffaac9','eclipse'],[50000,'Badai Fajar','#ffc083','storm'],
 [100000,'Legenda Raid','#ffdc73','legend'],[250000,'Penjaga Gerbang','#a9e9ff','aura'],
 [500000,'Ordo Fajar','#e7b4ff','runes'],[1000000,'Satu Juta Sorakan','#fff1a7','legend'],
].map(([n,label,color,visual])=>({n,label,color,visual}));
export function latestMilestone(likes){return MILESTONES.findLast(item=>item.n<=likes);}
export function audioSnapshot(raid, brb) {
 const likes = raid.totalLikes ?? 0;
 const earned = MILESTONES.filter(item => item.n <= likes);
 return {raid, brb, likes, earned, latest: earned.at(-1)};
}
