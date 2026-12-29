shader_type canvas_item;
render_mode unshaded;
uniform bool planet;
uniform vec4 tint : source_color;

float hash21(vec2 v){
	vec3 a = fract(v.xyx * vec3(.1031,.1030,.0973));
	a += dot(a,a.yzx+33.33);
	return fract((a.x+a.y)*a.z);
}

float haze(vec2 p){
	vec2 i=floor(p), f=fract(p);
	f=f*f*(3.-2.*f);
	return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
		mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
}

void fragment(){
	vec2 screen = 1.0 / SCREEN_PIXEL_SIZE;
	vec2 p = (UV-.5)*screen;
	vec2 ratio = screen*TEXTURE_PIXEL_SIZE;
	vec2 uv = p*TEXTURE_PIXEL_SIZE/max(ratio.x,ratio.y);
	if(planet){
		float angle = .025*sin(TIME*.32);
		uv = mat2(vec2(cos(angle),sin(angle)),vec2(-sin(angle),cos(angle)))*uv*.95;
	}
	vec3 art = texture(TEXTURE,uv+.5).rgb;
	vec2 q = p/min(screen.x/1.77778,screen.y);
	vec2 flow = q*vec2(6.,4.)+vec2(-.18,.54)*TIME;
	float smoke = haze(flow);
	smoke = .65*smoke+.35*haze(flow*2.7+smoke*2.+TIME*.28);
	if(planet){
		float hot = smoothstep(.16,.68,art.r-art.b);
		float flame = haze(flow*vec2(10.,5.)+vec2(smoke*5.,TIME*3.));
		vec2 ripple = vec2(flame-.5,smoke-.5)*vec2(.004,.006);
		art = texture(TEXTURE,uv+.5+ripple*hot).rgb;
		float burst = smoothstep(.34,.85,smoke*.6+flame*.4);
		art *= .92+hot*burst*.65;
		art += vec3(1.,.32,.045)*hot*burst*.63;
		art += vec3(.54,.075,.009)*smoke*smoke*smoothstep(.15,.55,length(q));
	}else{
		art *= .44;
		art += tint.rgb*.24*smoke*smoke*smoothstep(.02,.48,q.y);
	}
	float title = 1.-smoothstep(.2,.62,length((q+vec2(0.,.04))*vec2(.83,2.4)));
	float bar = 1.-smoothstep(.01,.12,abs(q.y-.24));
	art *= (1.-.77*title)*(1.-.72*bar);
	COLOR = vec4(art,1.);
}
