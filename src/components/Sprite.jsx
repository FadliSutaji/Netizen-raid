import React from 'react';
import {bossAtlas,fighters} from '../assets/sprites';
const spriteBackgrounds=new Map([[bossAtlas,'url('+bossAtlas+')'],[fighters,'url('+fighters+')']]);
import umbra from '../assets/gerhana-boss.webp';
import fajar from '../assets/gerhana-hero.webp';
import gerhanaFighters from '../assets/gerhana-fighters.webp';
import {stageArt} from '../assets/stages';
const stageSprites=Object.values(stageArt).flatMap(({boss,hero})=>[boss,hero]);
for(const image of [umbra,fajar,gerhanaFighters,...stageSprites])spriteBackgrounds.set(image,'url('+image+')');
export {umbra,fajar,gerhanaFighters};
export default function Sprite({image,col,row,rows,mirror=false}){
 return <div className="sprite" style={{backgroundImage:spriteBackgrounds.get(image),backgroundSize:'800% '+rows*100+'%',backgroundPosition:col*100/7+'% '+row*100/(rows-1)+'%',transform:mirror?'scaleX(-1)':undefined}}/>;
}
