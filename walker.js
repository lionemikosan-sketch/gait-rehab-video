/* 歩く人の描画。gait.js の関節角度から、時刻 p（歩行周期 0〜100%）の姿勢を計算して SVG にする */
(()=>{
const G=window.GAIT,R=Math.PI/180;
const at=(a,p)=>{p=((p%100)+100)%100;const i=Math.floor(p),f=p-i;return a[i]*(1-f)+a[(i+1)%100]*f;};
/* 筋活動 0〜1（配布テキストの表の時期に合わせた目安） */
const ACT={
 gmax:[[-8,0],[-3,.8],[2,1],[9,.9],[16,0]],
 gmed:[[-3,0],[4,.8],[14,1],[30,.8],[40,.15],[46,0]],
 ilio:[[36,0],[46,.5],[56,.9],[66,1],[78,.7],[88,0]],
 quad:[[-14,0],[-6,.6],[3,1],[12,.9],[24,.3],[31,0],[49,0],[54,.55],[62,.55],[68,0]],
 ham:[[-16,.25],[-9,1],[0,.9],[8,.6],[14,0],[60,0],[66,.45],[80,.4],[84,.25]],
 ta:[[-40,0],[-36,.7],[-24,.75],[-8,.75],[0,1],[8,.8],[14,0]],
 tri:[[8,0],[16,.4],[32,.7],[44,1],[52,.8],[60,.25],[63,0]]};
const act=(m,p)=>{const k=ACT[m];let v=0;[p-100,p,p+100].forEach(q=>{for(let i=0;i<k.length-1;i++)if(q>=k[i][0]&&q<=k[i+1][0]){const f=(q-k[i][0])/(k[i+1][0]-k[i][0]);v=Math.max(v,k[i][1]*(1-f)+k[i+1][1]*f);}});return v;};
/* 1本の脚。座標は 地面=0・上が正、進行方向が正 */
function leg(p,hx,hy,o){
  const h=o?o.h:at(G.hip,p),k=o?o.k:at(G.knee,p),a=o?o.a:at(G.ank,p);
  const t=(h-G.TILT)*R,s=t-k*R,f=s+a*R;
  const kx=hx+G.TH*Math.sin(t),ky=hy-G.TH*Math.cos(t),ax=kx+G.SH*Math.sin(s),ay=ky-G.SH*Math.cos(s);
  const pt=(u,v)=>[ax+u*Math.cos(f)-v*Math.sin(f),ay+u*Math.sin(f)+v*Math.cos(f)];
  const heel=pt(-G.HB,-G.FH),mt=pt(G.MT,-G.FH);
  const pp=((p%100)+100)%100;
  let te=0;const fd=f/R;                              // 足趾の角度（MTP で反る）
  if(!o&&pp>28&&pp<63)te=Math.min(0,Math.max(fd,-90))*(pp<56?1:Math.max(0,1-(pp-56)/14));
  else if(!o&&pp>=63&&pp<70)te=fd*Math.max(0,(1-(63-56)/14))*(1-(pp-63)/7);
  return {hx,hy,kx,ky,ax,ay,t:t/R,s:s/R,f:fd,te,heel,mt,h,k,a};
}
/* 全身の姿勢。right=右脚の時刻 */
function pose(p,o){
  const py=o&&o.py||at(G.py,p),dx=o?0:at(G.px,p);
  return {p,hx:dx,hy:py,r:leg(p,dx,py,o&&o.r),l:leg(p+50,dx,py,o&&o.l),o};
}
const n=x=>x.toFixed(1);
const T=(x,y,rot)=>`transform="translate(${n(x)},${n(-y)}) rotate(${n(-rot)})"`;
const THIGH="M-23,-14 C-29,10 -24,50 -17,84 L-14.5,118 A14.5,14.5 0 0 0 14.5,118 L18,80 C24,48 27,14 22,-12 Z";
const SHANK="M-14,0 C-21,18 -23,38 -17,60 C-13,78 -9,96 -9,114 L9.5,114 C10,92 13,60 14,0 A14,14 0 0 0 -14,0 Z";
const FOOT="M-11,-9 C-14,-2 -20,8 -20,15 Q-20,20 -15,20 L46,20 L48,8 C34,4 18,-4 12,-9 Z";
const TOE="M-2,-12 C10,-11 22,-6 22,-1 Q22,0 19,0 L0,0 Z";
function limb(L,c){
  const foot=`<g ${T(L.ax,L.ay,L.f)}><path d="${FOOT}" fill="${c.shoe}"/><path d="M-20,15 L46,15 L46,20 L-15,20 Q-20,20 -20,15Z" fill="${c.sole}"/></g>
   <g ${T(L.mt[0],L.mt[1],L.f-L.te)}><path d="${TOE}" fill="${c.shoe}"/><path d="M0,-5 L21,-5 Q24,0 19,0 L0,0Z" fill="${c.sole}"/></g>`;
  return `${foot}<g ${T(L.kx,L.ky,L.s)}><path d="${SHANK}" fill="${c.leg}" stroke="${c.st||"none"}" stroke-width="${c.st?2:0}"/></g>
   <g ${T(L.hx,L.hy,L.t)}><path d="${THIGH}" fill="${c.leg}" stroke="${c.st||"none"}" stroke-width="${c.st?2:0}"/></g>${c.st?`<circle cx="${n(L.kx)}" cy="${n(-L.ky)}" r="12.5" fill="${c.leg}"/>`:""}`;
}
function arm(sx,sy,a,e,c){const u=74,w=66,t=a*R,s=(a+e)*R,ex=sx+u*Math.sin(t),ey=sy-u*Math.cos(t),wx=ex+w*Math.sin(s),wy=ey-w*Math.cos(s);
  return `<g stroke-linecap="round" fill="none" ${c.op?`opacity="${c.op}"`:""}><path d="M${n(ex)},${n(-ey)} L${n(wx)},${n(-wy)}" stroke="${c.skin}" stroke-width="15"/><path d="M${n(sx)},${n(-sy)} L${n(ex)},${n(-ey)}" stroke="${c.sleeve}" stroke-width="22"/><circle cx="${n(wx)}" cy="${n(-wy)}" r="10.5" fill="${c.skin}"/></g>`;}
/* 筋と骨（右脚だけ） */
const mc=v=>{const a=[236,214,204],b=[214,30,30];return `rgb(${a.map((x,i)=>Math.round(x+(b[i]-x)*v)).join(",")})`;};
function muscles(P,o){
  const L=P.r,p=P.p,only=o.only;
  const V=m=>{const v=act(m,p);return only&&!only.includes(m)?v*.22:v;};
  const sty=m=>{const v=V(m);return `fill="${mc(v)}" stroke="${v>.35?"#9F1515":"#CDB1A3"}" stroke-width="1.6"${only&&only.includes(m)&&v>.3?' filter="url(#mglow)"':""}`;};
  const th=(u,d)=>{const t=L.t*R;return [L.hx+d*Math.sin(t)+u*Math.cos(t),L.hy-d*Math.cos(t)+u*Math.sin(t)];};
  const pv=(x,y)=>[P.hx+x,P.hy+y];
  const q=(...a)=>a.map(z=>`${n(z[0])},${n(-z[1])}`);
  const bone='fill="#FFFDF6" stroke="#B8A898" stroke-width="1.8"';
  let s="";
  // 骨
  s+=`<g ${T(L.ax,L.ay,L.f)}><path d="M-15,16 C-17,4 -8,-2 0,-6 C10,-6 26,4 45,12 L45,17 L-12,17 Z" ${bone}/></g>`;
  s+=`<g ${T(L.kx,L.ky,L.s)}><path d="M-9,2 L10,2 C6,30 5,70 6,106 L-6,106 C-5,70 -4,30 -9,2Z" ${bone}/></g>`;
  s+=`<g ${T(L.hx,L.hy,L.t)}><path d="M-6,0 C-5,40 -5,80 -11,110 Q0,120 11,110 C5,80 6,40 7,0 Z" ${bone}/><circle r="9" ${bone}/></g>`;
  s+=`<g transform="translate(${n(P.hx)},${n(-P.hy)})"><path d="M-30,-44 C-12,-60 14,-58 26,-40 C22,-22 16,-14 14,0 C8,14 -8,14 -12,2 C-24,-4 -32,-24 -30,-44Z" ${bone}/></g>`;
  // 下腿
  s+=`<g ${T(L.kx,L.ky,L.s)}><path d="M-5,-4 C-23,14 -24,40 -14,62 C-11,76 -10,90 -11,104 L-7,104 C-5,80 -4,40 -5,-4Z" ${sty("tri")}/><path d="M9,10 C19,28 17,56 9,82 L8,108 L5,108 C5,70 4,36 9,10Z" ${sty("ta")}/></g>`;
  {const f=L.f*R,g=(u,v)=>[L.ax+u*Math.cos(f)-v*Math.sin(f),L.ay+u*Math.sin(f)+v*Math.cos(f)],sh=(u,d)=>{const t=L.s*R;return [L.kx+d*Math.sin(t)+u*Math.cos(t),L.ky-d*Math.cos(t)+u*Math.sin(t)];};
   const a=q(sh(-9,103),g(-15,-6)),b=q(sh(6.5,106),g(20,1));
   s+=`<path d="M${a[0]} L${a[1]}" stroke="${mc(V("tri"))}" stroke-width="6" stroke-linecap="round"/><path d="M${b[0]} L${b[1]}" stroke="${mc(V("ta"))}" stroke-width="4.5" stroke-linecap="round"/>`;}
  // 大腿
  s+=`<g ${T(L.hx,L.hy,L.t)}><path d="M-10,12 C-26,34 -24,78 -11,112 L-7,112 C-6,80 -4,40 -10,12Z" ${sty("ham")}/><path d="M10,4 C25,30 23,76 11,106 L6,106 C7,70 5,34 10,4Z" ${sty("quad")}/></g>`;
  {const k=th(11,105),t=L.s*R,tt=[L.kx+18*Math.sin(t)+10*Math.cos(t),L.ky-18*Math.cos(t)+10*Math.sin(t)],m=[(k[0]+tt[0])/2+5,(k[1]+tt[1])/2];const a=q(k,m,tt);
   s+=`<path d="M${a[0]} Q${a[1]} ${a[2]}" stroke="${mc(V("quad"))}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="${a[1].split(",")[0]}" cy="${a[1].split(",")[1]}" r="6" ${bone}/>`;}
  // 腸腰筋
  {const a=q(pv(6,50),pv(20,40),pv(23,8),th(8,34),th(3,32),pv(10,6),pv(6,30));
   s+=`<path d="M${a[0]} L${a[1]} C${a[2]} ${a[2]} ${a[3]} L${a[4]} C${a[5]} ${a[6]} ${a[0]}Z" ${sty("ilio")}/>`;}
  // 大殿筋
  {const a=q(pv(-28,42),pv(-52,18),th(-34,8),th(-9,46),th(-4,40),pv(-8,4),pv(-16,22));
   s+=`<path d="M${a[0]} C${a[1]} ${a[2]} ${a[3]} L${a[4]} C${a[5]} ${a[6]} ${a[0]}Z" ${sty("gmax")}/>`;}
  // 中殿筋
  {const a=q(pv(-24,47),pv(0,60),pv(20,45),th(3,5),th(-6,3));
   s+=`<path d="M${a[0]} Q${a[1]} ${a[2]} C${a[2]} ${a[3]} ${a[3]} L${a[4]} C${a[4]} ${a[0]} ${a[0]}Z" ${sty("gmed")}/>`;}
  return s;
}
/* 本体：o={x,y,s,mus,only,joint,ghost,dim} x,y=地面上の画面座標（骨盤の真下）*/
function draw(P,o){
  o=o||{};const s=o.s||1,m=o.mus;
  const near=m?{leg:"#FCEBDD",st:"#D9B9A2",shoe:"#FCEBDD",sole:"#D9B9A2"}:{leg:"#EE7B1C",shoe:"#B93C0A",sole:"#7F2A08"};
  const far=m?{leg:"#DDD6CF",shoe:"#CFC6BD",sole:"#B5AAA0"}:{leg:"#B7ADA4",shoe:"#8F857C",sole:"#6E655D"};
  const hx=P.hx,hy=P.hy,lean=P.o&&P.o.lean||0;
  const rl=P.o?P.o.ra:(P.r.t*.95),ll=P.o?P.o.la:(P.l.t*.95);       // 腕は反対の脚と同じ向き
  const shx=hx-1+Math.sin(lean*R)*142,shy=hy+142;
  const skin="#F2C7A3",navy="#33476B",navy2="#263754";
  const el=o.elbow||16;
  let g=`<g transform="translate(${n(o.x||0)},${n(o.y||0)}) scale(${s})" ${o.op?`opacity="${o.op}"`:""}>`;
  if(!o.noshadow)g+=`<ellipse cx="${n(hx+4)}" cy="3" rx="${P.o?70:92}" ry="7" fill="rgba(90,60,30,.13)"/>`;
  g+=arm(shx,shy,rl,el,{skin:"#DDAE88",sleeve:navy2,op:m?.35:0});
  g+=limb(P.l,far);
  // 頭・体幹
  const tb=`<g transform="translate(${n(hx)},${n(-hy)}) rotate(${n(lean)})">
   <rect x="-9" y="-186" width="19" height="34" rx="8" fill="${skin}"/>
   <g transform="translate(5,-212)"><ellipse rx="27" ry="31" fill="${skin}"/><path d="M25,0 q9,5 2,9z" fill="${skin}"/>
    <path d="M-29,6 C-36,-24 -16,-42 6,-38 C24,-36 32,-22 26,-13 C12,-10 2,-14 -4,-18 C-4,-6 -8,2 -12,4 C-14,12 -18,18 -22,20 C-26,16 -28,12 -29,6Z" fill="#3B2B23"/><ellipse cx="-9" cy="3" rx="4.5" ry="7" fill="#E8B58D"/>
    <circle cx="15" cy="-2" r="2.7" fill="#2A2523"/><path d="M12,14 q6,4 11,1" stroke="#A85B3C" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
   <path d="M-23,-150 C-14,-162 16,-162 24,-148 C31,-112 28,-60 25,${m?-30:16} L-26,${m?-30:16} C-29,-50 -31,-112 -23,-150Z" fill="${navy}"/></g>`;
  if(m){
    g+=limb(P.r,near);
    g+=`<g transform="translate(${n(hx)},${n(-hy)})"><path d="M-27,-36 L26,-36 C29,-10 26,10 22,20 L-24,20 C-34,4 -33,-16 -27,-36Z" fill="#FCEBDD" stroke="#D9B9A2" stroke-width="2"/></g>`;
    g+=tb+muscles(P,o);
  }else{
    g+=limb(P.r,near);g+=tb;
    g+=`<g transform="translate(${n(hx)},${n(-hy)})"><path d="M-26,8 L25,8 L23,22 L-25,22Z" fill="${navy}"/></g>`;
  }
  g+=arm(shx,shy,ll,el,{skin,sleeve:"#3E5580",op:m?.3:0});
  if(o.joint){const J={hip:[P.r.hx,P.r.hy,"#2563EB"],knee:[P.r.kx,P.r.ky,"#15803D"],ank:[P.r.ax,P.r.ay,"#7C3AED"]};
    o.joint.forEach(j=>{const a=J[j];g+=`<circle cx="${n(a[0])}" cy="${n(-a[1])}" r="${o.jr||13}" fill="#fff" stroke="${a[2]}" stroke-width="6"/>`;});}
  return g+`</g>`;
}
/* 骨盤を画面中央に固定したときの、地面の流れ（px） */
window.W={G,pose,draw,act,at,ACT,leg,
 stage:(p,o)=>draw(pose(p),o),
 PH:[["ic","初期接地","IC","踵接地",0,0],["lr","荷重応答期","LR","足底接地",0,12],["mst","立脚中期","MSt","立脚中期",12,31],["tst","立脚終期","TSt","踵離地",31,50],["psw","前遊脚期","PSw","足尖離地",50,62],["isw","遊脚初期","ISw","加速期",62,75],["msw","遊脚中期","MSw","遊脚中期",75,87],["tsw","遊脚終期","TSw","減速期",87,100]]};
})();
