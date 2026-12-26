shader_type canvas_item;
global uniform float stage_time;
render_mode unshaded;
uniform sampler2D screen : hint_screen_texture,filter_linear;
uniform bool night;
uniform vec4 charge;
uniform float pan;
uniform bool crt=true;
// Position relative to the fight line, intensity and column height fraction.
uniform vec4 flame;
uniform float fire_time;
float hash(vec2 p){
	vec3 p3=fract(vec3(p.xyx)*.1031);
	p3+=dot(p3,p3.yzx+33.33);
	return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
	vec2 i=floor(p),f=fract(p);
	f=f*f*(3.-2.*f);
	return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float dust(vec2 uv){
	float a=noise2(uv);
	return .56*a+.28*noise2(uv*2.15+a)+.16*noise2(uv*4.5);
}
void fragment(){
	vec2 p=charge.xy+(SCREEN_UV-charge.xy)/(1.+charge.z);
	vec2 offset=vec2(0.);
	float light_pool=0.;
	if(flame.z>0.){
		float unit=min(1./(SCREEN_PIXEL_SIZE.x*1280.),1./(SCREEN_PIXEL_SIZE.y*720.));
		vec2 world=(p-vec2(.5,.85))/SCREEN_PIXEL_SIZE/unit;
		vec2 d=world-flame.xy;
		vec2 hot=(d+vec2(0.,68.+flame.w*105.))/mix(vec2(112.,115.),vec2(164.,282.),flame.w);
		float shimmer=1.-smoothstep(.15,1.,dot(hot,hot));
		if(shimmer>0.){
			vec2 cells=world*vec2(.034,.051)+vec2(0.,fire_time*5.);
			offset=(vec2(noise2(cells),noise2(cells*.68+12.))-.5)*vec2(4.,1.7)
				*shimmer*flame.z*SCREEN_PIXEL_SIZE*unit;
		}
		vec2 ground=vec2(d.x,world.y-6.)/mix(vec2(222.,42.),vec2(325.,78.),flame.w);
		light_pool=(1.-smoothstep(.0,1.,dot(ground,ground)))*flame.z*(.44+.56*flame.w);
	}
	vec3 col=textureLod(screen,p+offset,0.).rgb;
	col+=vec3(1.,.34,.045)*light_pool*(night?.56:.35)*(1.-col);
	if(p.y>.2){
		float h=1.-p.y;
		float a=dust(vec2(p.x*3.1+pan*.14-stage_time*.05,h*2.2-stage_time*.18));
		float b=dust(vec2(p.x*5.2+pan*.203-stage_time*.09,h*3.3-stage_time*.28));
		float veil=(1.-smoothstep(0.,.64,h+(a-.5)*.34))*smoothstep(.24,.72,a*.58+b*.54);
		veil=max(veil,(1.-smoothstep(0.,.2,h))*(.68+.32*b));
		if(night){
			float warm=(1.-smoothstep(0.,.38,h))*(.88+.12*sin(stage_time*6.4));
			float wave=.5+.5*sin(p.x*10.+pan*.46-stage_time*.28+(b-a)*3.2);
			vec3 soot=mix(vec3(.06,.07,.10),vec3(.24,.11,.05),warm*.35);
			vec3 smoke=mix(vec3(.42,.46,.54),vec3(.76,.42,.22),warm*.52);
			float light=smoothstep(.32,.72,wave*.65+b*.45);
			col=mix(col,mix(soot,smoke,light),min(.68,veil*.66));
		}
		else col=mix(col,mix(vec3(.76,.54,.30),vec3(1.,.86,.58),smoothstep(.30,.75,b)),veil*.36);
	}
	if(charge.z>0.){
		vec2 delta=p-charge.xy;
		float dist=length(delta*vec2(SCREEN_PIXEL_SIZE.y/SCREEN_PIXEL_SIZE.x,1.));
		col*=1.-min(1.,charge.z*16.)*.48*smoothstep(.22,1.08,dist);
		if(charge.w>0.){
			vec2 split=delta*charge.w*.007;
			col.r+=.5*(texture(screen,p+split).r-texture(screen,p).r);
			col.b+=.5*(texture(screen,p-split).b-texture(screen,p).b);
			col+=charge.w*(.065+.36*exp(-dist*5.));
		}
	}
	if(crt){
		vec2 pixel=floor(FRAGCOORD.xy);
		col+=(hash(pixel+floor(stage_time*12.))-.5)*.05;
		col=pow(clamp((col-3./255.)/(252./255.),vec3(0.),vec3(1.)),vec3(2.2/.96));
	}
	COLOR=vec4(col,1.);
}
