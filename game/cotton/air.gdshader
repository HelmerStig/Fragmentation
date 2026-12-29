shader_type canvas_item;
global uniform float stage_time;
render_mode unshaded;
uniform sampler2D screen : hint_screen_texture,filter_linear;
uniform bool night;
uniform vec4 charge;
uniform vec4 finish;
uniform vec4 ko;
uniform vec4 drive_hit;
uniform vec2 wall_shock;
uniform vec4 rush_a;
uniform vec4 rush_b;
uniform vec3 deflect = vec3(0.,0.,25.);
uniform float drive_dir;
// Shot weight, signed fire/steel palette, impact envelope, finisher.
uniform vec4 cinema;
uniform vec4 destruction;
uniform vec4 ground_pulse;
uniform float pan;
uniform bool crt=true;
uniform bool results=false;
// Position relative to the fight line, intensity and column height fraction.
uniform vec4 flame;
uniform vec4 orb_heat;
uniform vec4 column_heat;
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
// Project a broken light field into the ground plane, before the CRT pass.
vec3 ground_light(vec2 pos,vec3 surface){
	vec2 d=pos-ground_pulse.xy;
	if(abs(d.x)>440. || abs(d.y)>112.) return vec3(0.);
	bool hot=ground_pulse.w>0.;
	float t=ground_pulse.z;
	d.y*=4.2;
	d/=clamp(1.+d.y*.00085,.7,1.4);
	vec2 patch=d*vec2(.018,.012);
	float n=dust(patch+noise2(patch*.54)*2.);
	float r=length(d)*(1.+.42*(n-.5));
	float front=mix(38.,345.,1.-exp(-t*.105));
	float wave=exp(-abs(r-front)*.022);
	float pool=exp(-r*.008)*(1.-smoothstep(front,front+65.,r));
	float grain=noise2(patch*6.);
	float glow=smoothstep(.35,.76,n+.17*grain);
	float fade=1.-smoothstep(hot?12.:4.,hot?40.:22.,t);
	float light=(wave*.46+pool*.79)*(.18+glow)*fade*abs(ground_pulse.w);
	light*=1.-smoothstep(290.,418.,length(d));
	vec3 hue=hot?vec3(1.,.26,.035):vec3(.29,.64,1.);
	return light*(hue+surface*.6+vec3(.38,.29,.12)*glow*glow);
}
void fragment(){
	vec2 p=charge.xy+(SCREEN_UV-charge.xy)/(1.+charge.z);
	p=vec2(.5,.53)+(p-vec2(.5,.53))/(1.+finish.x)+finish.yz;
	vec2 offset=vec2(0.);
	if(dot(wall_shock,wall_shock)>0.){
		p=.5+(p-.5)/(1.+.054*length(wall_shock))+wall_shock*vec2(.019,.011);
	}
	float deflect_power=1.-smoothstep(8.,25.,deflect.z);
	float ripple=0.;
	if(deflect_power>0.){
		vec2 center=clamp(deflect.xy,vec2(.24),vec2(.76));
		p=center+(p-center)/(1.+deflect_power*(.115+.056*exp(-deflect.z*.32)));
		vec2 ray=p-deflect.xy;
		float radius=length(ray*vec2(SCREEN_PIXEL_SIZE.y/SCREEN_PIXEL_SIZE.x,1.));
		ripple=exp(-abs(radius-.04-.035*deflect.z)*44.)*deflect_power;
		p-=ray*.085*ripple;
	}
	for(int i=0;i<2;i++){
		vec4 wake=i==0?rush_a:rush_b;
		if(wake.z>0.){
			vec2 local=(p-wake.xy)*vec2(SCREEN_PIXEL_SIZE.y/SCREEN_PIXEL_SIZE.x*wake.w,1.);
			float field=1.-smoothstep(.05,.4,length((local+vec2(.31,0.))*vec2(.86,1.3)));
			field*=smoothstep(.06,.32,-local.x);
			offset.x+=.005*wake.w*wake.z*field*sin(local.y*98.+fire_time*44.+local.x*8.);
		}
	}
	if(ko.w>0.){
		vec2 pivot=clamp(ko.xy,vec2(.26),vec2(.74));
		float zoom=ko.w*(.08+.15*smoothstep(0.,10.,ko.z));
		p=pivot+(p-pivot)/(1.+zoom);
	}
	vec2 impact_ray=vec2(0.);
	float impact_wave=0.;
	float kick=0.;
	if(drive_hit.w!=0.){
		float t=drive_hit.z;
		float power=abs(drive_hit.w);
		kick=power*exp(-.17*t)*(1.-smoothstep(12.,20.,t));
		float zoom=.088*power*(1.-smoothstep(1.,19.,t));
		vec2 pivot=clamp(drive_hit.xy,vec2(.31),vec2(.69));
		vec2 recoil=vec2(-drive_dir*cos(2.48*t)*.018,sin(2.07*t+.55)*.012);
		p=pivot+(p-pivot)/(1.+zoom)+recoil*kick;
		impact_ray=p-drive_hit.xy;
		vec2 d=impact_ray*SCREEN_PIXEL_SIZE.y/SCREEN_PIXEL_SIZE;
		float impact_radius=length(d);
		float front=.055+.68*(1.-exp(-.106*t));
		impact_wave=exp(-abs(impact_radius-front)*38.)*(1.-smoothstep(1.,21.,t));
		p-=impact_ray*impact_wave*.073;
	}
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
	vec3 emission=vec3(0.);
	if(orb_heat.z!=0. || column_heat.z>0.){
		float unit=min(1./(SCREEN_PIXEL_SIZE.x*1280.),1./(SCREEN_PIXEL_SIZE.y*720.));
		vec2 world=(p-vec2(.5,.85))/SCREEN_PIXEL_SIZE/unit;
		vec2 d=world-orb_heat.xy;
		d.x*=orb_heat.z;
		if(orb_heat.z!=0. && d.x>-290. && d.x<165. && abs(d.y)<165.){
			float age=max(0.,orb_heat.w);
			float live=1.-smoothstep(0.,12.,age);
			float swirl=dust(d*vec2(.014,.036)+vec2(fire_time*9.,-fire_time*1.7));
			float radius=length(d)+(swirl-.5)*16.;
			float wake=smoothstep(-285.,-64.,d.x)*(1.-smoothstep(-52.,8.,d.x));
			wake*=exp(-abs(d.y+(swirl-.5)*57.)*.034);
			float edge=exp(-abs(radius-48.-age*6.)*.115);
			float core=exp(-dot(d,d)*.00069);
			emission+=live*(vec3(.98,.34,.045)*(edge*.42+wake*swirl*.86)+vec3(.68,.77,.48)*core);
			offset.y+=(swirl-.5)*wake*live*14.*SCREEN_PIXEL_SIZE.y*unit;
			offset+=d*vec2(orb_heat.z,1.)*edge*live*.038*SCREEN_PIXEL_SIZE*unit;
		}
		vec2 q=vec2((world.x-column_heat.x)*column_heat.w,-world.y);
		if(column_heat.z>0. && abs(q.x)<265. && q.y> -55. && q.y<670.){
			float age=column_heat.y;
			float live=column_heat.z*(1.-smoothstep(30.,57.,age));
			float rise=smoothstep(-2.,8.,age);
			vec2 cells=q*vec2(.024,.009)-vec2(0.,fire_time*7.);
			float noise=dust(cells+vec2(sin(q.y*.026+fire_time*6.)*.45,0.));
			float plume=rise*smoothstep(-12.,53.,q.y)*(1.-smoothstep(305.,650.,q.y));
			float ribbon=q.x+(noise-.5)*105.;
			float flow=plume*exp(-abs(ribbon)*.016);
			float base=exp(-length(q*vec2(.009,.051)))*smoothstep(-18.,1.,age);
			float front=exp(-abs(length(q*vec2(1.,4.))-max(age,0.)*14.)*.043);
			front*=rise*(1.-smoothstep(7.,18.,age));
			emission+=live*(vec3(1.,.33,.038)*(base+front*.51+flow*noise)+vec3(.8,.71,.22)*flow*flow);
			offset.x+=live*plume*(noise-.5)*11.*(1.-smoothstep(92.,240.,abs(q.x)))*SCREEN_PIXEL_SIZE.x*unit;
		}
	}
	vec2 zone=(p-destruction.xy)*vec2(SCREEN_PIXEL_SIZE.y/SCREEN_PIXEL_SIZE.x,1.);
	float r=length(zone);
	float heat=0.;
	float ring=0.;
	if(cinema.x>0.){
		float radius=.06+.81*(1.-cinema.z);
		ring=exp(-55.*abs(r-radius))*cinema.z;
		offset+=zone*ring*.10;
		if(cinema.y>0. && destruction.w>0.){
			vec2 uv=zone*vec2(12.,6.)+vec2(0.,destruction.z*5.);
			float n=dust(uv+noise2(uv*1.6));
			float spread=.12+.34*cinema.w;
			heat=destruction.w*smoothstep(.22,.78,n)*exp(-abs(zone.x)*.86/spread)
				*smoothstep(-.59,-.23,zone.y)*(1.-smoothstep(.06,.12,zone.y));
			offset.x+=(n-.5)*heat*.044;
		}
	}
	vec3 col=textureLod(screen,p+offset,0.).rgb;
	if(finish.w>.01){
		vec2 ray=(p-vec2(.5,.52))*finish.w*.055;
		col=.5*col+.25*(texture(screen,p-ray).rgb+texture(screen,p+ray).rgb);
	}
	col+=vec3(1.,.34,.045)*light_pool*(night?.56:.35)*(1.-col);
	col+=emission*(1.-col);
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
			col+=charge.w*(.045+.21*exp(-dist*5.));
		}
	}
	if(cinema.x>0.){
		vec3 light=cinema.y>0.?vec3(1.,.26,.025):vec3(.39,.8,1.);
		float u=cinema.x;
		float flash=cinema.z*(.32+.68*cinema.w);
		col*=1.-u*.49*smoothstep(.18,.78,length(SCREEN_UV-.5));
		col+=u*(light*(ring+flash*exp(-r*4.))+vec3(1.7,.39,.025)*heat+vec3(1.,.78,.18)*heat*heat);
		if(cinema.y>0. && destruction.z>2.23 && destruction.z<3.94){
			float tick=destruction.z*60.;
			float energy=smoothstep(134.,159.,tick)*(1.-smoothstep(226.,236.,tick));
			vec2 local=zone-vec2(0.,.07);
			if(abs(local.x)<.29 && abs(local.y)<.17){
				float height=clamp(-local.y*16.,0.,1.);
				float flow=dust(local*vec2(37.,9.)+vec2(0.,destruction.z*4.));
				float width=mix(.134,.048,height)*(.64+.7*flow);
				float plume=exp(-abs(local.x)/width-abs(local.y+.024)*23.);
				float pool=exp(-length(local*vec2(8.,61.)));
				float field=energy*(plume*(.52+flow)+pool);
				col=mix(col,vec3(.025,.19,.95),min(.82,field));
				col+=vec3(.22,.74,1.)*field*field*.52;
			}
		}
		if(cinema.w>.5 && cinema.z>.86) col=mix(col,light*smoothstep(.2,.48,dot(col,vec3(.3,.6,.1))),.64);
		float edge=min(SCREEN_UV.y,1.-SCREEN_UV.y);
		col*=smoothstep(.065*u,.065*u+.003,edge);
	}
	if(ground_pulse.w!=0.){
		float unit=min(1./(SCREEN_PIXEL_SIZE.x*1280.),1./(SCREEN_PIXEL_SIZE.y*720.));
		col+=ground_light((p-.5)/SCREEN_PIXEL_SIZE/unit,col)*(1.-clamp(col,0.,1.));
	}
	if(drive_hit.w!=0.){
		float t=drive_hit.z;
		vec2 d=impact_ray*SCREEN_PIXEL_SIZE.y/SCREEN_PIXEL_SIZE;
		float impact_radius=length(d);
		vec2 axis=d/max(.001,impact_radius);
		vec3 hue=drive_hit.w>0.?vec3(1.,.112,.014):vec3(.035,.48,1.);
		float fade=1.-smoothstep(0.,24.,t);
		float grain=noise2(axis*43.+floor(impact_radius*12.)*.12);
		float brush=noise2(axis*14.+impact_radius*2.-t*.15);
		float flecks=noise2(d*96./(.48+t*.055));
		float streak=smoothstep(.71,.95,flecks)*grain*(1.-smoothstep(.22,.62,impact_radius))*fade;
		vec2 split=impact_ray*(.025*kick+.019*impact_wave);
		col.r=mix(col.r,texture(screen,clamp(p+split,vec2(.001),vec2(.999))).r,.65);
		col.b=mix(col.b,texture(screen,clamp(p-split,vec2(.001),vec2(.999))).b,.65);
		float ink=smoothstep(.48,.86,brush+.25*grain)*impact_wave;
		col*=1.-min(.72,.42*kick*smoothstep(.12,.6,impact_radius)+ink*.62);
		col+=hue*(streak*1.35+ink*(.16+grain)+exp(-impact_radius*6.)*kick);
		col+=vec3(1.,.93,.79)*(exp(-impact_radius*26.)*kick*2.+ink*ink*.81+streak*streak*.34);
	}
	if(ko.w>0.){
		vec2 ray=p-ko.xy;
		float edge=smoothstep(.08,.58,length(ray*vec2(1.42,1.)));
		float shock=exp(-ko.z*.18)*ko.w;
		vec2 shift=ray*.093*shock*edge;
		col=mix(col,(texture(screen,p-shift).rgb+texture(screen,p-shift*.5).rgb)*.5,.58*edge);
		col*=1.-edge*.63*ko.w;
		col+=vec3(1.,.51,.19)*shock*(1.-edge)*.43;
	}
	if(deflect_power>0.){
		float gray=dot(col,vec3(.299,.587,.114));
		vec3 steel=vec3(.47,.68,.91)*gray;
		col=mix(col,steel,deflect_power*.86*(1.-smoothstep(.12,.48,col.b-col.r)));
		col+=vec3(.09,.54,1.)*ripple*smoothstep(.29,.83,noise2((p-deflect.xy)*52.));
	}
	if(results) col=textureLod(screen,SCREEN_UV,0.).rgb;
	if(crt){
		vec2 pixel=floor(FRAGCOORD.xy);
		col+=(hash(pixel+floor(stage_time*12.))-.5)*.05*smoothstep(0.,.12,col);
		// Keep shadow steps in the 8-bit viewport. Paired with crt.gdshader.
		col=clamp(col,0.,1.);
		col=max(col*.189465,pow(col,vec3(2.2)));
	}
	COLOR=vec4(col,1.);
}
