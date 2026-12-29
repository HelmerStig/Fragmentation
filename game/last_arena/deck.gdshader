shader_type spatial;
render_mode unshaded, cull_disabled;
uniform sampler2D fighter_a : source_color,filter_linear,repeat_disable;
uniform sampler2D fighter_b : source_color,filter_linear,repeat_disable;
uniform vec4 rect_a;
uniform vec4 rect_b;
uniform bool alternate;
uniform vec2 flash;
uniform float actor_scale=1.;
varying vec3 world;
void vertex(){ world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz; }
float hash(vec2 p){
	vec3 p3=fract(vec3(p.xyx)*.1031);
	p3+=dot(p3,p3.yzx+33.33);
	return fract((p3.x+p3.y)*p3.z);
}
float grain(vec2 p){
	vec2 i=floor(p),f=fract(p);
	f=f*f*(3.-2.*f);
	return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void fragment(){
	vec2 p=world.xz;
	float grit=grain(p*vec2(34.,231.));
	float wet=grain(p*vec2(3.,11.))*.45+grain(p*vec2(.8,2.1))*.55;
	float rough=.65*grit+.35*wet;
	vec2 panel=p/vec2(2.12,1.42)+.5;
	vec2 edge=abs(fract(panel)-.5);
	float seam=max(edge.x,edge.y);
	vec3 col=vec3(.072,.081,.132)*(.52+rough+hash(floor(panel))*.44);
	col+=vec3(.15,.12,.17)*smoothstep(.48,.489,seam);
	col*=1.-.86*smoothstep(.49,.497,seam);
	col*=.42+.58*smoothstep(.011,.019,length(edge-vec2(.445,.425)));
	float ripple=(rough-.5)*.24;
	col+=vec3(.58,.13,.025)*pow(grain(vec2(p.x*3.+ripple,.5)),4.)*max(.15,wet)*1.8;
	bool right=p.x>0.;
	float side=right?1.:-1.;
	vec3 neon=right?vec3(1.,.065,.255):vec3(.025,.75,1.);
	float energy=right?flash.y:flash.x;
	vec2 local=p-vec2(side*4.24,0.);
	float r=length(local);
	float radial=abs(r-2.03);
	float angle=atan(local.y,local.x);
	float dash=step(.12,fract(angle*3.82));
	col+=neon*(.08+wet*.28+energy*.32)*exp(-r*r*.27);
	col+=neon*(.36+energy)*exp(-radial*6.);
	col+=neon*(1.-smoothstep(.024,.042,radial))*(.2+dash*1.25);
	col+=neon*exp(-abs(r-2.18)*78.);
	col+=neon*pow(max(0.,1.-abs(local.x+ripple)*.48),4.)*wet*.42;
	vec2 contact=local*vec2(.46,3.8)/actor_scale;
	float shadow=exp(-dot(contact,contact));
	col*=1.-.93*shadow;
	// Continue the view ray under the deck to the mirrored sprite plane.
	vec3 ray=world-CAMERA_POSITION_WORLD;
	vec3 hit=world-ray*world.z/ray.z;
	vec2 uv=vec2(.5,411./512.)+vec2(-side*(hit.x-side*4.24+ripple*.42),hit.y+ripple*.18)/(6.7*actor_scale);
	if(world.z>=0. && all(greaterThan(uv,vec2(0.))) && all(lessThan(uv,vec2(1.)))){
		vec4 ref=right?texture(fighter_b,rect_b.xy+uv*rect_b.zw):texture(fighter_a,rect_a.xy+uv*rect_a.zw);
		if(right && alternate) ref.rgb*=vec3(.47,.81,1.);
		col=mix(col,ref.rgb,ref.a*.59*(.21+rough)*exp(-world.z*.65));
	}
	if(abs(p.y-2.45)<.12){
		col=mix(col,vec3(.94,.53,.085)*rough,step(.45,fract((p.x+p.y)*2.)));
	}
	ALBEDO=col;
}
