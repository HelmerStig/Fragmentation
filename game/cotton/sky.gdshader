shader_type spatial;
global uniform float stage_time;
render_mode unshaded,cull_disabled,fog_disabled;
uniform bool night;
void vertex(){ POSITION=vec4(VERTEX.xy,-1.,1.); }
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 p){
	vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
	return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float cloud(vec2 p){return .54*noise2(p)+.28*noise2(2.1*p)+.14*noise2(4.4*p)+.07*noise2(9.*p);}
void fragment(){
	float pan=CAMERA_POSITION_WORLD.x*.012;
	vec2 p=vec2((SCREEN_UV.x-.5)*VIEWPORT_SIZE.x/VIEWPORT_SIZE.y,1.-SCREEN_UV.y);
	float y=clamp((p.y-.24)/.76,0.,1.);
	vec3 col=mix(vec3(1.,.68,.3),vec3(.86,.58,.34),smoothstep(0.,.45,y));
	col=mix(col,vec3(.36,.34,.42),smoothstep(.4,1.,y));
	float d=distance(p,vec2(-.46-pan*1.15,.64));
	col+=vec3(1.,.76,.36)*(.65*exp(-5.2*d)+.34*exp(-1.7*d)+.16*exp(-.7*d));
	col=mix(vec3(1.,.98,.88),col,smoothstep(.056,.068,d));
	vec2 uv=vec2(p.x*1.75+pan*4.18+stage_time*.009,p.y*4.6+.6);
	float c=cloud(uv+vec2(.5,-.2)*cloud(uv*1.5));
	col=mix(col,vec3(.92,.74,.53),smoothstep(.44,.78,c)*.68*(1.-smoothstep(.62,.98,p.y)));
	if(night){
		col=mix(vec3(.135,.095,.082),vec3(.022,.035,.072),y);
		vec2 stars=floor((p+vec2(pan,0.))*390.);
		col+=smoothstep(.998,1.,hash(stars))*.56*y;
		float moon=distance(p,vec2(-.37-pan,.82));
		col+=vec3(.58,.73,1.)*(.92*(1.-smoothstep(.043,.046,moon))+.38*exp(-moon*9.));
		float glow=exp(-4.*abs(p.x+.49+pan*6.))+exp(-4.*abs(p.x-.55+pan*5.));
		col=mix(col,vec3(.12,.13,.18),smoothstep(.4,.8,c)*.75);
		col+=vec3(1.,.42,.1)*glow*(.36+.14*sin(stage_time*3.)*c)*(1.-y)*(.6+c);
	}
	ALBEDO=clamp(col,vec3(0.),vec3(1.));
}
