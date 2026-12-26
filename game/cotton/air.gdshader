shader_type canvas_item;
render_mode unshaded;
uniform sampler2D screen : hint_screen_texture,filter_linear;
uniform bool night;
uniform float pan;
uniform bool crt=true;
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
	vec2 p=SCREEN_UV;
	vec3 col=textureLod(screen,p,0.).rgb;
	if(p.y>.2){
		float h=1.-p.y;
		float a=dust(vec2(p.x*3.1+pan*.14-TIME*.05,h*2.2-TIME*.18));
		float b=dust(vec2(p.x*5.2+pan*.203-TIME*.09,h*3.3-TIME*.28));
		float veil=(1.-smoothstep(0.,.64,h+(a-.5)*.34))*smoothstep(.24,.72,a*.58+b*.54);
		veil=max(veil,(1.-smoothstep(0.,.2,h))*(.68+.32*b));
		if(night){
			float warm=(1.-smoothstep(0.,.38,h))*(.88+.12*sin(TIME*6.4));
			float wave=.5+.5*sin(p.x*10.+pan*.46-TIME*.28+(b-a)*3.2);
			vec3 soot=mix(vec3(.06,.07,.10),vec3(.24,.11,.05),warm*.35);
			vec3 smoke=mix(vec3(.42,.46,.54),vec3(.76,.42,.22),warm*.52);
			float light=smoothstep(.32,.72,wave*.65+b*.45);
			col=mix(col,mix(soot,smoke,light),min(.68,veil*.66));
		}
		else col=mix(col,mix(vec3(.76,.54,.30),vec3(1.,.86,.58),smoothstep(.30,.75,b)),veil*.36);
	}
	if(crt){
		vec2 pixel=floor(FRAGCOORD.xy);
		col+=(hash(pixel+floor(TIME*12.))-.5)*.05;
		col=pow(clamp((col-3./255.)/(252./255.),vec3(0.),vec3(1.)),vec3(2.2/.96));
	}
	COLOR=vec4(col,1.);
}
