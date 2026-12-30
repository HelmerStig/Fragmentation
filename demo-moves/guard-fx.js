/* Scudo di parata. Coordinate nei frame originali 768 x 768, indici da zero. */
const guardFx = (() => {
  const anchors = {
    Block: [12, 548, 218],
    CrouchBlock: [18, 464, 427]
  };
  const slaveAnchors = {Block:[12,526,193], CrouchBlock:[9,527,412]};
  const nazyAnchors = {Block:[17,517,231], CrouchBlock:[23,518,332]};
  const duration = 230, radius = 128;
  const layer = document.createElement('canvas');
  layer.width = layer.height = radius*2;
  let gpu;
  const vertex = `
    attribute vec2 position;
    varying vec2 pt;
    void main(){
      pt=position*128.0;
      gl_Position=vec4(position,0.,1.);
    }`;
  const fragment = `
    precision mediump float;
    varying vec2 pt;
    uniform float t;
    float hex(vec2 p,float angle){
      float c=cos(angle),s=sin(angle);
      vec2 q=abs(mat2(c,-s,s,c)*p);
      return max(q.x,dot(q,vec2(.5,.8660254)));
    }
    float stroke(float dist,float width){
      return 1.-smoothstep(width,width+1.1,abs(dist));
    }
    float star(vec2 p,float extent,float width){
      vec2 q=abs(p);
      return 1.-smoothstep(.88,1.,max(q.x,q.y)/extent+min(q.x,q.y)/width);
    }
    void main(){
      float fade=1.-t;
      float r=length(pt);
      float shield=16.+86.*pow(t,.72);
      float glow=(1.-smoothstep(0.,24.+115.*t,r))*max(0.,1.-t/.65);
      float cyan=stroke(hex(pt,t*.25)-shield*.866,max(.65,3.5*fade))*fade;
      float white=stroke(hex(pt,-t*.2)-shield*.641,max(.5,1.75*fade))*fade;
      float ringTime=max(0.,(t-.104)/.896);
      float ring=step(.104,t)*stroke(r-20.-98.*pow(ringTime,.75),max(.6,2.5*fade))*(1.-ringTime);
      float f=min(1.,t/.52);
      cyan+=star(vec2(pt.x+pt.y,pt.x-pt.y)*.7071,22.+46.*f,6.+4.*f)*(1.-f);
      white+=star(pt,14.+30.*f,4.+3.*f)*(1.-f);
      for(int i=0;i<10;i++){
        float k=float(i);
        float angle=(k/9.-.5)*4.084+sin(k*23.)*.1;
        float age=t/(.65+.35*fract(k*.618));
        vec2 center=vec2(cos(angle),sin(angle))*(190.+290.*fract(k*.371))*.23*t;
        center.y-=11.64*t*t;
        vec2 d=abs(pt-4.*floor(center/4.+.5));
        float spark=step(max(d.x,d.y),mod(k,3.)<.5?4.:2.)*max(0.,1.-age);
        cyan+=spark;
        white+=spark*mod(k,2.);
      }
      vec3 rgb=vec3(.16,.85,1.)*(cyan+.65*glow)+vec3(.5,.94,1.)*.85*ring+vec3(white+glow*.23);
      gl_FragColor=vec4(min(rgb,vec3(1.)),min(1.,max(rgb.r,max(rgb.g,rgb.b))));
    }`;
  function init(){
    const gl=layer.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
    if(!gl)return null;
    const program=gl.createProgram();
    function attach(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertex);
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'position');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    const time=gl.getUniformLocation(program,'t');
    return t=>{
      gl.uniform1f(time,t);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }
  layer.addEventListener('webglcontextlost',e=>{ e.preventDefault();gpu=null; });
  layer.addEventListener('webglcontextrestored',()=>{gpu=undefined;});
  function fallback(ctx,t){
    ctx.globalAlpha=1-t;
    ctx.strokeStyle='#52e6ff';
    ctx.lineWidth=7-5*t;
    const r=16+86*t**.72;
    ctx.beginPath();
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+Math.PI/6+t*.25;
      ctx.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    ctx.closePath();ctx.stroke();
    ctx.strokeStyle='white';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,0,r*.74,0,2*Math.PI);ctx.stroke();
  }
  function phase(c,time,impactMs){
    const anchor=anchors[c.move];
    if(!anchor || impactMs==null)return -1;
    const age=time-impactMs;
    return age>=0 && age<duration?age/duration:-1;
  }
  function draw(ctx,move,t,character){
    if(gpu===undefined){
      try{gpu=init()}catch(error){console.warn(error);gpu=null}
    }
    const [,x,y]=(character==='Nazy'?nazyAnchors:character==='Slave'?slaveAnchors:anchors)[move];
    ctx.save();
    ctx.translate(x,y);
    ctx.globalCompositeOperation='lighter';
    if(gpu){
      gpu(t);
      ctx.drawImage(layer,-radius,-radius);
    }else fallback(ctx,t);
    ctx.restore();
  }
  return {phase,draw,supports:move=>Object.hasOwn(anchors,move)};
})();
