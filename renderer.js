const vertex=`attribute vec3 p,n;
uniform mat3 rot;uniform vec3 center;uniform vec2 scale,offset;
varying vec3 normal,pos;
void main(){pos=rot*(p-center);normal=rot*n;normal*=normal.z<0.?-1.:1.;gl_Position=vec4(pos.xy*scale+offset,-pos.z*.6,1.);}`;
const frag=`#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 normal,pos;
uniform int mode;
void main(){
 vec3 f=normalize(cross(dFdx(pos),dFdy(pos)));
 vec3 n=mode==1?f:normalize(normal);
 float lambert=.6*max(0.,dot(n,normalize(vec3(-.52,.62,.65))))+.21*max(0.,dot(n,normalize(vec3(.75,.36,.27))));
 vec3 base=mix(vec3(.32,.38,.41),vec3(.99,.975,.94),clamp(lambert*1.16+.14*n.z,0.,1.));
 base+=.13*pow(max(0.,dot(n,normalize(vec3(-.32,.35,1.)))),32.);
 base+=vec3(.15,.17,.18)*pow(1.-abs(n.z),3.);
 if(mode==2)base=.5+.5*n;
 if(mode==3)base=vec3(.10,.25,.28);
 gl_FragColor=vec4(base,1.);}`;
async function unpack(b){
 const bytes=new Uint8Array(b);
 const ab=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const [nv,nf]=new Uint32Array(ab,0,2),q=new Int16Array(ab,8,3*nv),j=new DataView(ab,8+6*nv);
 const p=new Float32Array(3*nv),n=new Float32Array(3*nv),f=new Uint32Array(3*nf);
 for(let i=0;i<nv;i++)for(let k=0;k<3;k++)p[i*3+k]=q[k*nv+i]/50000;
 let ix=0;
 for(let i=0;i<nf;i++){
   ix+=j.getUint32(4*i,true);const a=ix,b=ix+j.getUint32(4*(nf+i),true),c=ix+j.getUint32(4*(2*nf+i),true);
   f[3*i]=a;f[3*i+1]=b;f[3*i+2]=c;
   const x=3*a,y=3*b,z=3*c,dx=p[y]-p[x],dy=p[y+1]-p[x+1],dz=p[y+2]-p[x+2],ex=p[z]-p[x],ey=p[z+1]-p[x+1],ez=p[z+2]-p[x+2];
   const u=dy*ez-dz*ey,v=dz*ex-dx*ez,w=dx*ey-dy*ex;
   for(let k=0;k<3;k++){
    let h=3*f[3*i+k],s=n[h]*u+n[h+1]*v+n[h+2]*w<0?-1:1;
    n[h]+=s*u;n[h+1]+=s*v;n[h+2]+=s*w;
   }
 }
 for(let i=0;i<n.length;i+=3){let r=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=r;n[i+1]/=r;n[i+2]/=r}
 return {p,n,f};
}
function axes(){
 let s=Math.sin(yaw),c=Math.cos(yaw),u=Math.sin(pitch),v=Math.cos(pitch);
 return [-c,-s*u,s*v,s,-c*u,c*v,0,v,u];
}
// CPU rasterizer for WebGL-disabled browsers. Uses the same indexed triangles and camera.
function cpu(canvas){
 const ctx=canvas.getContext('2d');
 let m,points,shade;
 return {load(x){m=x;points=new Float32Array(x.p.length);shade=new Float32Array(x.p.length)},draw(){
  if(!m||!canvas.clientWidth)return;
  const fac=Math.min(1,680/Math.max(canvas.clientWidth,canvas.clientHeight));
  const W=canvas.width=Math.round(canvas.clientWidth*fac),H=canvas.height=Math.round(canvas.clientHeight*fac);
  const img=ctx.createImageData(W,H),pix=img.data,depth=new Float32Array(W*H).fill(-2);
  const mat=axes(),scale=(claw?3:.905)*zoom*Math.min(W,H),c=claw?[-.345,.16,.304]:[0,0,0],mode=$('shade').selectedIndex;
  const {p,n,f}=m;
  for(let i=0;i<p.length;i+=3){
   const x=p[i]-c[0],y=p[i+1]-c[1],z=p[i+2]-c[2];
   for(let k=0;k<3;k++){
    const a=mat[k],b=mat[3+k],d=mat[6+k];
    points[i+k]=a*x+b*y+d*z;shade[i+k]=a*n[i]+b*n[i+1]+d*n[i+2];
   }
   if(shade[i+2]<0){shade[i]*=-1;shade[i+1]*=-1;shade[i+2]*=-1}
   points[i]=points[i]*scale+(1+pan[0])*W*.5;
   points[i+1]=-points[i+1]*scale+(1-pan[1])*H*.5;
  }
  for(let i=0;i<f.length;i+=3){
   const a=f[i]*3,b=f[i+1]*3,d=f[i+2]*3,x=points[a],y=points[a+1],z=points[a+2],
    u=points[b]-x,v=points[b+1]-y,w=points[b+2]-z,r=points[d]-x,s=points[d+1]-y,t=points[d+2]-z,h=u*s-v*r;
   if(Math.abs(h)<1e-9)continue;
   const xmin=Math.max(0,Math.ceil(x+Math.min(0,u,r))),xmax=Math.min(W-1,Math.floor(x+Math.max(0,u,r))),
   ymin=Math.max(0,Math.ceil(y+Math.min(0,v,s))),ymax=Math.min(H-1,Math.floor(y+Math.max(0,v,s)));
   for(let Y=ymin;Y<=ymax;Y++)for(let X=xmin;X<=xmax;X++){
    const l=((X-x)*s-(Y-y)*r)/h,o=((Y-y)*u-(X-x)*v)/h,q=1-l-o;
    if(l<0||o<0||q<0)continue;
    const index=Y*W+X,dep=z+l*w+o*t;
    if(dep<=depth[index])continue;
    depth[index]=dep;let j=index*4;
    let nx,ny,nz;
    if(mode===1){nx=(v*t-w*s)*scale/h;ny=(u*t-w*r)*scale/h;nz=1}
    else{nx=shade[a]*q+shade[b]*l+shade[d]*o;ny=shade[a+1]*q+shade[b+1]*l+shade[d+1]*o;nz=shade[a+2]*q+shade[b+2]*l+shade[d+2]*o}
    const len=Math.hypot(nx,ny,nz)||1;
    if(mode===2){pix[j]=128+127*nx/len;pix[j+1]=128+127*ny/len;pix[j+2]=128+127*nz/len}
    else{
     let g=mode===3?(Math.min(q,l,o)<.14?55:227):98+127*Math.max(0,(-.52*nx+.62*ny+.65*nz)/len)+21*nz/len;
     pix[j]=g;pix[j+1]=g+5;pix[j+2]=g+6
    }
    pix[j+3]=255;
   }
  }
  ctx.putImageData(img,0,0);
 }};
}
function display(canvas){
 const g=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});
 if(!g)return cpu(canvas);
 if(!g.getExtension('OES_element_index_uint')||!g.getExtension('OES_standard_derivatives'))throw Error('请在支持 WebGL 的浏览器中打开');
 const prog=g.createProgram();
 for(const [type,source] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,frag]]){
  const shader=g.createShader(type);g.shaderSource(shader,source);g.compileShader(shader);
  if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
  g.attachShader(prog,shader);
 }
 g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));
 g.useProgram(prog);g.enable(g.DEPTH_TEST);g.clearColor(0,0,0,0);
 const uniforms={};for(let k of ['rot','center','scale','offset','mode'])uniforms[k]=g.getUniformLocation(prog,k);
 let pos=g.createBuffer(),nor=g.createBuffer(),tri=g.createBuffer(),lines=g.createBuffer(),mesh,lineReady=false;
 function attr(k,b,d){
  const a=g.getAttribLocation(prog,k);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);
  g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,g.FLOAT,false,0,0);
 }
 return {load(m){
   mesh=m;lineReady=false;attr('p',pos,m.p);attr('n',nor,m.n);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,tri);g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.f,g.STATIC_DRAW);
 },draw(){
  if(!mesh||!canvas.clientWidth)return;
  const scale=Math.min(2,window.devicePixelRatio||1),w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale);
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  let z=(claw?6.0:1.81)*zoom*Math.min(w,h),m=$('shade').selectedIndex;
  g.uniform1i(uniforms.mode,m);g.uniform2f(uniforms.scale,z/w,z/h);
  g.uniform2fv(uniforms.offset,pan);g.uniform3fv(uniforms.center,claw?[-.345,.16,.304]:[0,0,0]);
  g.uniformMatrix3fv(uniforms.rot,false,axes());
  if(m===3&&!lineReady){
   const f=mesh.f,a=new Uint32Array(f.length*2);
   for(let i=0;i<f.length;i+=3){let j=i*2;a[j]=a[j+5]=f[i];a[j+1]=a[j+2]=f[i+1];a[j+3]=a[j+4]=f[i+2]}
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,lines);g.bufferData(g.ELEMENT_ARRAY_BUFFER,a,g.STATIC_DRAW);lineReady=true;
  }
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m===3?lines:tri);
  g.drawElements(m===3?g.LINES:g.TRIANGLES,mesh.f.length*(m===3?2:1),g.UNSIGNED_INT,0);
 }};
}
