// Random scribbles against Rig.ts: no NaN, feet never under the ground, legs never longer than their bones. Run: npx tsc --target es2019 --module commonjs --outDir /tmp/rig Assets/Scripts/Rig.ts && node tools/test_rig.cjs /tmp/rig/Rig.js
const R=require(process.argv[2]);let bad={},n=0;
for(let k=0;k<400;k++){const w=480,h=510,g=new Uint8Array(w*h);let x=Math.random()*w,y=Math.random()*h,L=3+Math.random()*400|0,a=Math.random()*7;for(let i=0;i<L;i++){a+=Math.random()-.5;x=Math.min(w-1,Math.max(0,x+Math.cos(a)*4));y=Math.min(h-1,Math.max(0,y+Math.sin(a)*4));for(let u=-6;u<7;u++)for(let v=-6;v<7;v++){const X=x+u|0,Y=y+v|0;if(X>=0&&Y>=0&&X<w&&Y<h)g[Y*w+X]=1}}
const r=R.makeRig(w,h,(X,Y)=>g[Y*w+X]===1,2);if(!r){bad.nul=(bad.nul||0)+1;continue}n++;const G=R.standing(r);
for(let i=0;i<60;i++)for(const [m,p] of [['pop',R.pop(r,i/60*2)],['walk',R.walk(r,i/20,1)],['walkL',R.walk(r,i/20,-1)],['leap',R.leap(r,i/59)],['dance',R.dance(r,i/15)]]){
 const v=JSON.stringify(p);if(/null/.test(v))bad[m+'NaN']=(bad[m+'NaN']||0)+1;for(const l of p.legs){if(p.dy+l.ankle[1]+R.SOLE>G+3)bad[m+'under']=(bad[m+'under']||0)+1;const d=Math.hypot(l.ankle[0]-l.knee[0],l.ankle[1]-l.knee[1]);if(d>R.BONE+1)bad[m+'long']=(bad[m+'long']||0)+1}}}
console.log(n,'drawings ok; problems:',bad)
