// The drawings on the shed's wall and bench (see models/shed.py): the pen, then the map
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lerp=(a,b,k)=>a+(b-a)*k,INK='#2c2420',PEN='#8b7f72';
function Sheet(g){let R=rng(11);const J=n=>(R()-.5)*2*n;
 const res=(P,d=3)=>{const o=[P[0]];for(let i=1;i<P.length;i++){const[a,b]=P[i-1],[c,e]=P[i],n=Math.max(1,Math.round(Math.hypot(c-a,e-b)/d));for(let k=1;k<=n;k++)o.push([lerp(a,c,k/n),lerp(b,e,k/n)])}return o};
 const spl=(P,n=10,shut)=>{const q=shut?[P.at(-1),...P,P[0],P[1]]:[P[0],...P,P.at(-1)],o=[];for(let i=1;i<q.length-2;i++)for(let s=0;s<n;s++){const t=s/n,[a,b,c,d]=[q[i-1],q[i],q[i+1],q[i+2]];o.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3)))}o.push(shut?o[0]:P.at(-1));return o};
 // a pen line: wavers, swells, and lifts now and then
 const pen=(P,w=1,{c=INK,a=.92,wob=.55,gap=0}={})=>{const q=res(P,2.2),f=R()*9,h=R()*9;g.strokeStyle=c;g.lineCap='round';g.globalAlpha=a;let lift=0;for(let i=1;i<q.length;i++){if(gap&&R()<gap)lift=2+R()*3;if(lift-->0)continue;const d=i=>[q[i][0]+wob*(Math.sin(i*.33+f)+.6*Math.sin(i*.11+h)),q[i][1]+wob*(Math.cos(i*.29+h)+.6*Math.sin(i*.13+f))],e=Math.min(1,i/4,(q.length-i)/4);g.lineWidth=w*(.55+.45*e)*(.8+.32*Math.sin(i*.17+f));g.beginPath();g.moveTo(...d(i-1));g.lineTo(...d(i));g.stroke()}g.globalAlpha=1};
 // a wash: a few thin coats, each cut a bit differently, with a wet edge
 const wash=(P,c,a=.3,spread=4,coats=7)=>{g.save();g.globalCompositeOperation='multiply';g.fillStyle=c;const q=res(P,7),mx=q.reduce((s,p)=>s+p[0],0)/q.length,my=q.reduce((s,p)=>s+p[1],0)/q.length;for(let k=0;k<coats;k++){const f=R()*9,h=R()*9,m=1-k*.035*R();g.globalAlpha=a/coats*1.7;g.beginPath();q.forEach(([x,y],i)=>{const n=spread*(Math.sin(i*.21+f)+.7*Math.sin(i*.47+h)+.5*(R()-.5));const X=mx+(x-mx)*m+n,Y=my+(y-my)*m+n*Math.cos(i*.4+f);i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();g.fill()}g.globalAlpha=a*.5;g.strokeStyle=c;g.lineWidth=.9;g.beginPath();q.forEach(([x,y],i)=>{const n=spread*.5*Math.sin(i*.21);i?g.lineTo(x+n,y+n):g.moveTo(x+n,y+n)});g.closePath();g.stroke();g.restore()};
 const oval=(x,y,a,b,n=14,r=0)=>Array.from({length:n},(_,i)=>{const t=i/n*6.283;return[x+Math.cos(t+r)*a,y+Math.sin(t+r)*b]});
 const blob=(x,y,a,b,c,al=.4,s=1.5)=>wash(spl(oval(x,y,a,b,9),5,1),c,al,s,5);
 const hatch=(x,y,l,n,dx,ang=1.15,w=.55,c=INK)=>{for(let i=0;i<n;i++){const X=x+i*dx+J(.6),Y=y+J(1),L=l*(.7+.5*R());pen([[X,Y],[X-Math.cos(ang)*L,Y+Math.sin(ang)*L]],w,{c,a:.75,wob:.2})}};
 // a tree: a scalloped top, shade on the right, a bit of trunk
 const tree=(x,y,s=1,col='#8aa04c',o={})=>{const r=11*s,ry=10*s,cy=y-15*s,c=o.c??INK,w=o.w??.95;if(col){blob(x-1,cy+1,r*1.02,ry*1.02,col,.62,1.6*s);blob(x+r*.35,cy+ry*.35,r*.6,ry*.5,'#4f6b3a',.4,1.2*s)}
  pen([[x-1.6*s,cy+ry*.75],[x-1.3*s,y-1],[x-3.2*s,y+.5]],w*.9,{c,wob:.2});pen([[x+1.9*s,cy+ry*.75],[x+1.6*s,y-1],[x+3.6*s,y+.6]],w*.9,{c,wob:.2});
  const n=9+Math.round(R()*2),q=[];for(let i=0;i<n;i++){const t0=i/n*6.283+.3,t1=(i+1)/n*6.283+.3,p=(t,k)=>[x+Math.cos(t)*r*k,cy+Math.sin(t)*ry*k],m=(t0+t1)/2;q.push(spl([p(t0,.94),p(m-.12,1.13+J(.05)),p(m+.12,1.13+J(.05)),p(t1,.94)],4))}q.forEach(s=>pen(s,w,{c,wob:.25}));
  if(!o.bare){hatch(x+r*.15,cy+ry*.05,r*.62,5,r*.17,1.05,.5,c);for(const[a,b]of[[-.45,-.25],[-.1,-.5],[-.4,.3]])pen(spl([[x+a*r-2.4*s,cy+b*ry+.8*s],[x+a*r,cy+b*ry-1.4*s],[x+a*r+2.4*s,cy+b*ry+.6*s]],3),.6,{c,wob:.1,a:.7})}};
 const tuft=(x,y,s=1,c=INK)=>{for(const k of[-1,-.3,.4,1])pen([[x+k*1.6*s,y],[x+k*3.2*s,y-(4.2-Math.abs(k)*1.4)*s]],.55,{c,a:.7,wob:.15})};
 const hill=(P,y0,col,side=1)=>{const q=spl(P,12);if(col)wash([...q,[P.at(-1)[0],y0],[P[0][0],y0]],col,.42,3);pen(q,1.15);for(let i=6;i<q.length-6;i+=2){const s=q[Math.min(q.length-1,i+3)][1]-q[i-3][1];if(s*side>1.2||R()<.12){const L=(6+R()*15)*(s*side>1.2?1:.45),[x,y]=q[i];pen(spl([[x+J(1),y+2.5],[x+L*.28*side,y+L*.55],[x+L*.4*side,y+L]],4),.5,{a:.7,wob:.25})}}};
 const text=(t,x,y,s,{c=INK,r=0,f='700',al='center',a=1}={})=>{g.save();g.translate(x,y);g.rotate(r);g.font=`${f} ${s}px Caveat`;g.textAlign=al;g.fillStyle=c;g.globalAlpha=a;g.fillText(t,0,0);g.restore()};
 const flowers=(x,y,a,b,c,n,stem=1)=>{blob(x,y,a*.95,b,c,.2,2.5);for(let i=0;i<n;i++){const t=R()*6.28,q=Math.sqrt(R()),X=x+Math.cos(t)*q*a,Y=y+Math.sin(t)*q*b;if(stem)pen([[X,Y],[X+J(.8),Y+4]],.45,{a:.65,wob:.1});g.save();g.globalCompositeOperation='multiply';g.fillStyle=c;g.globalAlpha=.85;g.beginPath();g.ellipse(X,Y,1.5+R()*.8,1.2+R()*.7,R()*3,0,7);g.fill();g.restore()}};
 const house=(x,y,s=1)=>{const p=(a,b)=>[x+a*s,y+b*s];wash([p(-18,-13),p(-12,-26),p(14,-26),p(20,-13)],'#c9602f',.6,1);wash([p(-16,-13),p(18,-13),p(18,0),p(-16,0)],'#efe0bb',.5,1);
  pen([p(-19,-12.5),p(-12.5,-26),p(14,-26),p(20.5,-12.5),p(-19,-12.5)],1);pen([p(-16,-12),p(-16,0),p(18,0),p(18,-12)],1);pen([p(7,-26),p(7,-32),p(11,-32),p(11,-26)],.9);for(const a of[-11,-3])pen([p(a,-9),p(a+5,-9),p(a+5,-4),p(a,-4),p(a,-9)],.7,{wob:.15});pen([p(7,0),p(7,-8.5),p(12,-8.5),p(12,0)],.8,{wob:.15});for(let i=0;i<4;i++)pen([p(-13+i*7,-17+J(1)),p(-10+i*7,-17+J(1))],.5,{a:.6});pen(spl([p(9,-34),p(12,-39),p(8,-43),p(12,-49)],5),.6,{a:.55})};
 const mill=(x,y,s=1)=>{const p=(a,b)=>[x+a*s,y+b*s];wash([p(-6,0),p(-4,-22),p(4,-22),p(6,0)],'#efe0bb',.5,1);pen([p(-6.5,0),p(-4,-22),p(4,-22),p(6.5,0)],1);pen(spl([p(-4.5,-22),p(0,-28),p(4.5,-22)],5),1);for(let i=0;i<4;i++){const t=.45+i*1.571,u=[Math.cos(t),Math.sin(t)],v=[-u[1],u[0]],o=p(0,-22);pen([o,[o[0]+u[0]*17*s,o[1]+u[1]*17*s]],.9);pen([[4,0],[4,4],[17,4],[17,0]].map(([a,b])=>[o[0]+(u[0]*a+v[0]*b)*s,o[1]+(u[1]*a+v[1]*b)*s]),.6,{wob:.15});for(const a of[8,12])pen([[a,0],[a,4]].map(([a,b])=>[o[0]+(u[0]*a+v[0]*b)*s,o[1]+(u[1]*a+v[1]*b)*s]),.45,{wob:.1})}pen([p(-2,0),p(-2,-6),p(2,-6),p(2,0)],.7,{wob:.1})};
 const hive=(x,y,s=1,o={})=>{const p=(a,b)=>[x+a*s,y+b*s];g.fillStyle='#f4e7c8';g.fillRect(x-11*s,y-23*s,22*s,23*s);wash([p(-10,-18),p(10,-18),p(10,-1),p(-10,-1)],'#d99a3c',.75,.8);wash([p(-12,-23),p(12,-23),p(12,-18),p(-12,-18)],'#9aa6a4',.5,.6);
  pen([p(-12.5,-23),p(12.5,-23),p(12.5,-18),p(-12.5,-18),p(-12.5,-23)],1.25,{wob:.25});pen([p(-10.5,-18),p(-10.5,-1),p(10.5,-1),p(10.5,-18)],1.25,{wob:.25});pen([p(-10.5,-10),p(10.5,-10)],.9,{wob:.25});pen([p(-4,-3.4),p(4,-3.4)],1.8,{wob:.1});pen([p(-8,-1),p(-9.5,4)],1.2,{wob:.1});pen([p(8,-1),p(9.5,4)],1.2,{wob:.1});pen([p(-3,-14.5),p(3,-14.5)],.9,{wob:.1});hatch(x+5*s,y-17*s,5*s,4,1.7*s,1.2,.45)};
 const bee=(x,y,s=1,r=0)=>{g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);g.fillStyle='#e8a92c';g.beginPath();g.ellipse(0,0,3.6,2.3,0,0,7);g.fill();pen(oval(0,0,3.7,2.4,12).concat([[3.7,0]]),.7,{wob:.1});pen([[-.6,-2.2],[-.6,2.2]],.9,{wob:0});pen([[1.2,-2],[1.2,2]],.9,{wob:0});pen(oval(-.6,-3.6,1.6,2.3,9,.3),.5,{wob:.05});pen(oval(1.6,-3.5,1.5,2.1,9,-.3),.5,{wob:.05});g.restore()};
 const buzz=(P,o={})=>{const q=spl(P,16);for(let i=0;i<q.length-3;i+=5)pen([q[i],q[i+1],q[i+2]],.9,{a:.7,wob:.1,...o})};
 const ring=(x,y,a,b,c)=>{for(let k=0;k<2;k++)pen(spl(Array.from({length:12},(_,i)=>{const t=i/11*6.6+k*1.1-1.2;return[x+Math.cos(t)*(a+k*2+J(1.4)),y+Math.sin(t)*(b+k*1.6+J(1.4))]}),6),1.7,{c,a:.9,wob:.4})};
 const paper=(W,H)=>{g.fillStyle='#ecdfc3';g.fillRect(0,0,W,H);for(let i=0;i<W*H/170;i++){g.globalAlpha=.035+.05*R();g.fillStyle=R()<.5?'#8a6a3c':'#fff8e4';const x=R()*W,y=R()*H,l=1+R()*5,t=R()*3;g.fillRect(x,y,l*Math.cos(t)+.6,l*Math.sin(t)*.4+.6)}g.globalAlpha=1;for(let i=0;i<9;i++)blob(R()*W,R()*H,50+R()*90,40+R()*80,'#d8bd8a',.12,14);
  for(const y of[H/3,H*2/3]){const v=g.createLinearGradient(0,y-9,0,y+9);v.addColorStop(0,'rgba(110,80,40,0)');v.addColorStop(.48,'rgba(110,80,40,.16)');v.addColorStop(.52,'rgba(255,250,235,.5)');v.addColorStop(1,'rgba(255,250,235,0)');g.fillStyle=v;g.fillRect(0,y-9,W,18)}{const x=W/2,v=g.createLinearGradient(x-8,0,x+8,0);v.addColorStop(0,'rgba(110,80,40,0)');v.addColorStop(.48,'rgba(110,80,40,.13)');v.addColorStop(.52,'rgba(255,250,235,.45)');v.addColorStop(1,'rgba(255,250,235,0)');g.fillStyle=v;g.fillRect(x-8,0,16,H)}
  const e=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.4,W/2,H/2,Math.hypot(W,H)*.56);e.addColorStop(0,'rgba(120,80,36,0)');e.addColorStop(1,'rgba(120,80,36,.3)');g.fillStyle=e;g.fillRect(0,0,W,H)};
 const tea=(x,y,r)=>{g.save();g.globalCompositeOperation='multiply';for(let i=0;i<5;i++){g.globalAlpha=.1;g.strokeStyle='#9a6a34';g.lineWidth=1+R()*3;g.beginPath();g.ellipse(x+J(1),y+J(1),r+J(1.5),r*.97+J(1.5),0,R()*6,R()*3+9);g.stroke()}g.restore()};
 return{R,J,spl,pen,wash,oval,blob,hatch,tree,tuft,hill,text,flowers,house,mill,hive,bee,buzz,ring,paper,tea}}

// the 4 places as drawings, each round its own middle
function places(s){const{R,J,spl,pen,wash,oval,blob,hatch,tree,tuft,hill,text,flowers,house,mill}=s;return{
 heath(x,y){hill([[x-98,y+4],[x-70,y-18],[x-38,y-36],[x-6,y-34],[x+26,y-14],[x+50,y+2]],y+6,'#a486a6');hill([[x-44,y+8],[x-8,y-12],[x+28,y-25],[x+60,y-14],[x+96,y+8]],y+12,'#b18aae');hill([[x-98,y+30],[x-66,y+4],[x-34,y-4],[x,y+14],[x+30,y+30]],y+34,'#a9964e');
  flowers(x-40,y+20,34,8,'#9b4a92',34);flowers(x+34,y+14,30,8,'#9b4a92',28);flowers(x+76,y+22,13,6,'#dba51e',13);for(let i=0;i<9;i++)tuft(x-80+i*20+J(5),y+36+J(6),.9);
  for(const[a,h]of[[-14,13],[-6,10],[1,14]]){wash([[x+a-3,y+44],[x+a-2,y+44-h],[x+a+2,y+43-h],[x+a+3,y+44]],'#9a958c',.6,.6);pen([[x+a-3,y+44],[x+a-2,y+44-h],[x+a+2,y+43-h],[x+a+3,y+44]],.9);hatch(x+a+2,y+46-h,5,2,1.2,1.3,.45)}},
 wood(x,y){const T=[];for(let r=0;r<5;r++)for(let i=0;i<7-(r%2);i++)T.push([x-66+i*22+(r%2)*11+J(5),y-44+r*19+J(4),1+R()*.35]);T.filter(([a,b])=>((a-x)/74)**2+((b-y+14)/48)**2<1.02).sort((a,b)=>a[1]-b[1]).forEach(([a,b,k])=>tree(a,b,k,['#a3b862','#b4bf62','#93ad5c','#c4b55e'][Math.floor(R()*4)]));
  flowers(x-44,y+42,20,6,'#d58aa6',16);flowers(x+12,y+46,20,6,'#c04a90',18);for(let i=0;i<7;i++)tuft(x-66+i*21+J(6),y+58+J(4),.9)},
 meadow(x,y){blob(x,y+18,96,42,'#a9b862',.42,6);house(x-48,y-14,1.25);mill(x+52,y-14,1.15);tree(x-88,y-8,1.1);tree(x-10,y-18,.95,'#93a24a');tree(x+86,y-6,.9);
  // arch and fence
  pen(spl([[x+4,y+6],[x+4,y-7],[x+11,y-13],[x+18,y-7],[x+18,y+6]],6),1.1);pen(spl([[x+7,y+6],[x+7,y-5],[x+11,y-9.5],[x+15,y-5],[x+15,y+6]],6),.7);flowers(x+11,y-8,9,5,'#d9647c',12,0);for(const d of[-1,1]){for(let i=0;i<6;i++){const a=x+11+d*(13+i*6);pen([[a,y+6],[a,y-1],[a+1.2,y-2.6],[a+2.4,y-1],[a+2.4,y+6]],.65,{wob:.15})}pen([[x+11+d*11,y+2],[x+11+d*48,y+2+J(1)]],.65)}
  // pond
  wash(spl(oval(x-48,y+34,21,8.5,9),5,1),'#6fa0ac',.55,1);pen(spl(oval(x-48,y+34,22,9,9),6,1),1);for(const[a,b,l]of[[-56,32,9],[-46,36,12],[-38,32,6]])pen([[x+a,y+b],[x+a+l,y+b]],.5,{a:.6});for(const a of[-70,-67,-28]){pen([[x+a,y+33],[x+a+J(2),y+21]],.7);pen([[x+a,y+21],[x+a,y+17]],1.9,{c:'#6b4526',wob:.1})}
  flowers(x+42,y+28,16,6,'#d23c22',17);flowers(x+78,y+38,15,6,'#7459ac',17);flowers(x-54,y+56,17,5,'#c05090',14);for(let i=0;i<11;i++)tuft(x-92+i*19+J(6),y+[18,56,60][i%3]+J(4),.85)},
 orchard(x,y,known){const c=PEN;if(!known){for(let r=0;r<3;r++)for(let i=0;i<4;i++)if(R()<.78)tree(x-48+i*30+r*5,y-14+r*22,.95,null,{c,w:.65,bare:1});return}}}}

function draw(g,W,H,kind){const s=Sheet(g),P=places(s),{spl,pen,wash,text,tree,tuft,hive,bee,buzz,ring,J,R}=s;s.paper(W,H);
 const wide=W>H,at=wide?{heath:[290,225],wood:[930,235],meadow:[330,560],orchard:[960,590]}:{heath:[112,176],wood:[292,250],meadow:[118,432],orchard:[296,500]};
 if(!wide)s.tea(350,46,28);else s.tea(1170,110,46);
 if(!wide&&kind!=='bare')g.translate(0,-52);
 // the stream, with a bridge
 const riv=wide?[[700,-10],[640,120],[660,240],[610,340],[650,450],[620,560],[660,690],[640,810]]:[[252,-10],[212,62],[232,150],[186,238],[206,318],[222,372],[206,452],[232,540],[196,640],[210,740]],a=spl(riv,14),off=d=>a.map(([x,y],i)=>[x+d*(1+.25*Math.sin(i*.2)),y]);
 const rw=wide?10:6.5;wash([...off(-rw),...off(rw).reverse()],'#6fa0ac',.45,1.4);pen(off(-rw),1.1);pen(off(rw),1.1);for(let i=5;i<a.length-6;i+=7)pen(spl([[a[i][0]-3,a[i][1]],[a[i][0]-1,a[i][1]-1.4],[a[i][0]+3,a[i][1]+.4]],4),.55,{a:.6,wob:.1});
 // lanes, between the places she's been
 const lane=(L,un)=>{const q=spl(L,18);if(un){buzz(L,{c:PEN,a:.8});return}pen(q.map(([x,y])=>[x-2.6,y-1]),.7,{gap:.03});pen(q.map(([x,y])=>[x+2.6,y+2]),.7,{gap:.03})};
 const[he,wo,me,or]=[at.heath,at.wood,at.meadow,at.orchard];
 if(wide){lane([[he[0]+30,he[1]+90],[he[0]+70,he[1]+170],[me[0]+40,me[1]-90]]);lane([[me[0]+180,me[1]-40],[580,486],[645,472],[770,420],[wo[0]-60,wo[1]+120]]);lane([[700,452],[770,520],[or[0]-120,or[1]-20]],1)}
 else{lane([[he[0]+4,he[1]+56],[he[0]+34,he[1]+110],[he[0]+4,he[1]+168],[me[0]+4,me[1]-50]]);lane([[me[0]+78,me[1]-40],[190,372],[216,368],[256,352],[wo[0]-20,wo[1]+72]]);lane([[238,374],[262,410],[or[0]-6,or[1]-56]],1)}
 {const[x,y]=wide?[640,470]:[211,369];g.fillStyle='#ecdfc3';g.beginPath();g.moveTo(x-16,y+4);g.quadraticCurveTo(x,y-9,x+16,y+4);g.lineTo(x+16,y-3);g.quadraticCurveTo(x,y-15,x-16,y-3);g.fill();pen(spl([[x-17,y+5],[x-8,y-3],[x+8,y-3],[x+17,y+5]],6),1.1);pen(spl([[x-17,y-1],[x-8,y-9],[x+8,y-9],[x+17,y-1]],6),1.1);for(let i=-2;i<=2;i++)pen([[x+i*5,y-9+Math.abs(i)],[x+i*5,y-3+Math.abs(i)]],.7,{wob:.1})}
 // bits of country in between
 const bits=wide?[[180,360,1],[205,372,.8],[545,110,1],[520,640,.9],[545,655,1.1],[760,90,.9],[1090,330,1],[1120,345,.8],[200,660,1],[770,690,.9],[1050,140,1]]:[[24,300,.95],[42,310,.75],[172,96,.85],[372,366,.9],[30,560,1],[52,574,.8],[158,560,.85],[270,96,.7]];for(const[x,y,k]of bits)tree(x,y,k,['#8aa04c','#a3a04c'][Math.floor(R()*2)]);
 for(let i=0;i<(wide?46:22);i++){const x=R()*W,y=R()*H;if(Object.values(at).every(([a,b])=>Math.hypot(a-x,(b-y)*1.3)>105)&&a.every(([m,n])=>Math.hypot(m-x,n-y)>18))tuft(x,y,.8)}
 // fields: a few furrows
 for(const[x,y,n]of wide?[[500,330,9],[1090,400,12],[500,690,11],[720,150,8]]:[[14,330,8],[330,378,7],[14,610,9],[14,60,9]]){pen(spl([[x-6,y-4],[x+n*3,y-7],[x+n*6+3,y-4],[x+n*6+11,y+12],[x+n*6+9,y+27],[x+n*3,y+29],[x-2,y+26],[x-6,y-4]],6),.7,{gap:.02});for(let i=0;i<n;i++)pen(spl([[x+i*6,y],[x+i*6+5,y+10],[x+i*6+3,y+22]],4),.5,{a:.55,wob:.3});wash([[x-3,y-2],[x+n*6,y-3],[x+n*6+6,y+23],[x,y+24]],'#c79a4a',.3,2)}
 const z=wide?1.55:1;for(const k in at){g.save();g.translate(...at[k]);g.scale(z,z);P[k](0,0,false);g.restore()}
 // names, in the same pen
 const T=wide?35:22;text('The heath',he[0]-16,he[1]-48*z,T,{r:-.05});text("Wood's edge",wo[0],wo[1]-78*z,T,{r:.03});text('The meadow',me[0]-20,me[1]+94*z,T,{r:-.02});
 // hives
 const hv=wide?2.1:1.25,[hx,hy]=[he[0]+58*z,he[1]+34*z],[mx,my]=[me[0]+8*z,me[1]+42*z];
 if(kind!=='bare'){hive(mx,my,hv);text('Louisa',mx,my+(wide?37:24),wide?28:19);hive(hx-6,hy+14,hv);ring(hx-6,hy+1,30*hv/1.25,26*hv/1.25,'#c62a1c');text('Edith',hx-6,hy+(wide?80:50),wide?30:20,{c:'#c62a1c'});
  buzz(wide?[[mx+20,my-60],[560,430],[700,360],[850,345]]:[[mx+14,my-34],[180,340],[222,318],[250,316]]);bee(wide?872:262,wide?338:314,wide?2.4:1.5,-.3)}
}
