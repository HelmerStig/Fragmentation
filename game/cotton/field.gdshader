shader_type spatial;
global uniform float stage_time;
render_mode unshaded,cull_disabled;
uniform sampler2D diffuse : filter_linear_mipmap_anisotropic, repeat_enable;
uniform float detail_bias=0.;
uniform sampler2D relief : filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec3 tint;
uniform float strength;
uniform float cutoff;
uniform float wind;
uniform float shimmer;
uniform float fade;
uniform float gloss;
uniform bool night;
uniform vec3 emission;
uniform vec4 lights[5];
uniform bool ground=false;
uniform vec2 wagon_center;
uniform float wagon_y;
uniform vec2 wagon_axis;
uniform vec4 crop=vec4(0.,0.,1.,1.);
varying vec3 world;
varying vec3 normal_world;

void vertex(){
	float p=dot(MODEL_MATRIX[3].xz,vec2(.9,.6));
	float gust=.66*sin(stage_time*1.65+p)+.25*sin(stage_time*.83+p*.42)+.13*sin(stage_time*3.25+p*2.15);
	VERTEX.x+=gust*wind*max(VERTEX.y,0.);
	world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	normal_world=normalize(mat3(MODEL_MATRIX)*NORMAL);
	UV=mix(crop.xy,crop.zw,UV);
}
vec3 sun(vec3 pos,vec3 color,float radius,vec3 albedo,vec3 n,vec3 v){
	vec3 l=pos-world;
	float d=length(l);
	l/=max(d,.001);
	float a=(1.-smoothstep(0.,radius*2.9,d))/(1.+d*d/(radius*radius));
	float diffuse_light=mix(max(dot(n,l),0.),max((dot(n,l)+.22)/1.22,0.),.32);
	return color*a*(albedo*diffuse_light+gloss*pow(max(dot(n,normalize(l+v)),0.),18.));
}
float mud_hash(vec2 p){
	vec3 q=fract(p.xyx*.1031);
	q+=dot(q,q.yzx+33.33);
	return fract((q.x+q.y)*q.z);
}
float mud_noise(vec2 p){
	vec2 i=floor(p),f=fract(p);
	f=f*f*(3.-2.*f);
	return mix(mix(mud_hash(i),mud_hash(i+vec2(1,0)),f.x),mix(mud_hash(i+vec2(0,1)),mud_hash(i+vec2(1,1)),f.x),f.y);
}
float basin(vec2 p){
	return .58*mud_noise(p)+.28*mud_noise(2.1*p)+.14*mud_noise(4.3*p);
}
void fragment(){
	vec2 uv=UV;
	uv.x+=(sin(world.y*17.-stage_time*3.1+world.x*1.7)+.45*sin(world.y*29.-stage_time*4.3-world.x*2.6))*shimmer*(1.-smoothstep(.35,2.6,world.y));
	vec4 tex=texture(diffuse,uv,detail_bias);
	if(tex.a<cutoff)discard;
	vec3 albedo=tex.rgb*tint;
	vec3 n=normalize(normal_world);
	if(strength>.01){
		vec3 map=texture(relief,UV).xyz*2.-1.;
		vec3 tangent=normalize(cross(abs(n.y)<.95?vec3(0,1,0):vec3(0,0,-1),n));
		n=normalize((tangent*map.x+cross(n,tangent)*map.y)*strength+n*map.z);
	}
	vec3 v=normalize(CAMERA_POSITION_WORLD-world);
	if(night){
		vec3 moon=normalize(vec3(-.45,.72,-.52));
		float water=0.;
		float deep=0.;
		if(ground && world.z>-6.2 && world.z<3.6){
			vec2 p=world.xz*vec2(.62,1.05);
			vec2 warp=vec2(basin(p*1.2+vec2(1.7,3.1)),basin(p*1.2+vec2(6.2,2.4)))-.5;
			float lane=smoothstep(-6.2,-2.4,world.z)*(1.-smoothstep(1.1,3.6,world.z));
			float depth=(basin(p*1.35+warp*1.65)-.54)*1.55;
			depth+=(basin(world.xz*vec2(2.6,3.8)+warp*1.15)-.5)*.42-(dot(tex.rgb,vec3(.35,.45,.20))-.23)*.92;
			depth=mix(-1.,depth,lane);
			water=smoothstep(0.,.065,depth);
			deep=smoothstep(.03,.24,depth);
			albedo*=(1.-.49*smoothstep(-.14,.01,depth))*(1.-.45*water);
			float a=mud_noise(world.xz*vec2(4.2,7.)+stage_time*vec2(.8,.3));
			float b=mud_noise(world.xz*vec2(8.5,12.5)+stage_time*vec2(-1.1,.55));
			n=normalize(mix(n,vec3((a-.5)*.042+(b-.5)*.022,1.,(b-a)*.036),water));
		}
		vec3 lit_n=albedo*(mix(vec3(.08,.06,.05),vec3(.11,.15,.24),n.y*.5+.5)+vec3(.29,.39,.57)*max(dot(n,moon),0.)+emission);
		if(water>0.){
			float fresnel=.22+.78*pow(1.-clamp(dot(n,v),0.,1.),3.);
			vec3 sky=mix(vec3(.19,.16,.17),vec3(.09,.15,.26),clamp(reflect(-v,n).y*2.,0.,1.));
			lit_n=mix(lit_n,sky,water*fresnel*(.48+.42*deep));
			lit_n+=vec3(.29,.39,.57)*pow(max(dot(n,normalize(moon+v)),0.),52.)*water*(1.1+.9*deep);
		}
		for(int i=0;i<5;i++){
			vec4 light=lights[i];
			float phase=float(i)*2.34;
			float pulse=.84+.16*sin(stage_time*9.5+phase)*sin(stage_time*4.3+phase*1.7)+.08*sin(stage_time*17.2+phase);
			vec3 fire=(i==4?vec3(1.6,.88,.26):vec3(1.,.48,.10)*(i<2?2.75:1.85))*pulse;
			lit_n+=sun(light.xyz,fire,light.w,albedo,n,v);
			if(water>0.){
				vec3 ray=light.xyz-world;
				float spec=max(dot(normalize(normalize(ray)+v),n),0.);
				float ripple=.8+.2*sin(world.z*15.+world.x*5.+stage_time*7.+phase);
				lit_n+=water*fire*(1.2*pow(spec,40.)+.24*pow(spec,8.))*ripple/(1.+dot(ray,ray)/(light.w*light.w));
			}
		}
		float depth=length(CAMERA_POSITION_WORLD-world);
		float haze=(1.-smoothstep(0.,2.2,world.y))*.4*smoothstep(3.8,22.,depth);
		vec3 result=mix(lit_n,vec3(.072,.066,.08),clamp(1.-exp(-pow(depth*.032,1.65))+haze,0.,.92));
		ALBEDO=OUTPUT_IS_SRGB?result:pow(result,vec3(2.2));
	}else{
	vec3 lit=albedo*mix(vec3(.48,.28,.16),vec3(.68,.50,.34),n.y*.5+.5);
	lit+=albedo*vec3(1.32,.84,.36)*max(dot(n,normalize(vec3(-.72,.52,-.45))),0.);
	lit+=sun(vec3(-14.,9.5,-10.),vec3(1.55,.92,.36),36.,albedo,n,v);
	lit+=sun(vec3(6.,6.,-8.),vec3(.68,.44,.22),28.,albedo,n,v);
	if(ground){
		// In the wagon's local coordinates the drawbar occupies the left 28%.
		vec2 offset=world.xz-wagon_center;
		vec2 q=vec2(dot(offset,wagon_axis),dot(offset,vec2(-wagon_axis.y,wagon_axis.x)));
		vec2 base=(q-vec2(.70,.06))/vec2(2.18,1.95);
		float shade=.84*(1.-smoothstep(.38,1.,length(base)));
		// Intersect the view ray with the painted wagon. The three tyre bottoms
		// have different padding and apparent depths as the camera moves.
		vec2 normal=vec2(-wagon_axis.y,wagon_axis.x);
		vec3 ray=world-CAMERA_POSITION_WORLD;
		float t=dot(wagon_center-CAMERA_POSITION_WORLD.xz,normal)/min(-.001,dot(ray.xz,normal));
		vec3 hit=CAMERA_POSITION_WORLD+t*ray;
		vec2 local=vec2(dot(hit.xz-wagon_center,wagon_axis),hit.y-wagon_y);
		for(int i=0;i<3;i++){
			vec2 foot=i==0?vec2(-.61,.28):(i==1?vec2(.51,.04):vec2(1.8,.19));
			vec2 tyre=(local-foot)/vec2(.59,.085);
			shade=max(shade,.98*(1.-smoothstep(.15,1.,length(tyre))));
		}
		lit*=mix(vec3(1.),vec3(.14,.11,.14),shade);
	}
	float d=distance(CAMERA_POSITION_WORLD,world);
	float mist=(1.-smoothstep(0.,1.8,world.y))*.182*smoothstep(3.8,22.,d);
	vec3 fog=vec3(.94,.64,.34)+vec3(1.32,.84,.36)*.19*smoothstep(10.,29.,d)*smoothstep(0.,3.8,world.y);
	fog+=vec3(1.55,.92,.36)*.055*(1.-smoothstep(0.,2.6,world.y));
	vec3 col=mix(lit,fog,clamp(1.-exp(-pow(d*.02,1.65))+mist,0.,.92));
	col=mix(col,vec3(dot(col,vec3(.2126,.7152,.0722))),fade*smoothstep(10.,34.,d));
	ALBEDO=OUTPUT_IS_SRGB?col:pow(col,vec3(2.2));
}
}
