shader_type canvas_item;
render_mode unshaded;
uniform sampler2D horizontal : filter_linear,repeat_disable;
uniform bool crt=true;

// Active villa-arduino LCD preset from demo-moves/crt-presets.js.
vec3 phosphor(vec2 pixel){
	vec2 cell=vec2(6.5/3.,6.5);
	vec2 local=abs(mod(pixel,cell)-cell*.5);
	vec2 half_size=cell*vec2(.46,.43)*.11;
	vec2 edge=1.-smoothstep(half_size*.43,half_size,local);
	float channel=mod(floor(pixel.x/cell.x),3.);
	return vec3(.96)+6.15*edge.x*edge.y*vec3(float(channel<.5),float(channel==1.),float(channel>1.5));
}

// The web stage composites its CSS grille and glass after the WebGL pass.
vec3 overlay(vec3 c,vec2 p,vec2 size){
	vec2 px=floor(p*size);
	float stripe=mod(px.x,3.);
	if(stripe<1.)c=mix(c,vec3(255,45,30)/255.,.085);
	else if(stripe<2.)c=mix(c,vec3(35,255,90)/255.,.05);
	else c=mix(c,vec3(45,85,255)/255.,.085);
	float line=mod(px.y,4.);
	if(line<1.)c=mix(c,vec3(5,3,12)/255.,.28);
	else if(line<2.)c=mix(c,vec3(230,241,255)/255.,.04);
	float vignette=clamp((length((p-.5)*1.414214)-.26)/.74,0.,1.);
	c=mix(c,vec3(10,5,18)/255.,.52*vignette);
	vec2 margin=min(p,1.-p)*size;
	float d=min(margin.x,margin.y);
	c=mix(c,vec3(5,2,12)/255.,.48*exp(-d/14.));
	c=mix(c,vec3(0.),.82*exp(-d/1.5));
	vec2 ray=size*vec2(.819152,.573576);
	float glass=max(0.,1.-dot(p,ray)/(.38*(ray.x+ray.y)));
	c=mix(c,vec3(224,239,255)/255.,.095*glass);
	return mix(c,vec3(220,235,255)/255.,.12*(1.-step(1.,d)));
}

void fragment(){
	vec3 c=texture(TEXTURE,UV).rgb;
	if(crt){
		vec2 pixel=vec2(UV.x,1.-UV.y)/TEXTURE_PIXEL_SIZE;
		float ca=(.55+1.15*length(UV-.5))*TEXTURE_PIXEL_SIZE.x;
		c=vec3(
			texture(TEXTURE,UV+vec2(ca,0.)).r,
			c.g,
			texture(TEXTURE,UV-vec2(ca,0.)).b
		);
		vec3 glow=vec3(0.);
		for(int i=0;i<8;i++){
			float a=float(i)*.785398163;
			vec2 off=vec2(cos(a),sin(a))*.55;
			glow+=texture(TEXTURE,UV+off*vec2(1.,-1.)*TEXTURE_PIXEL_SIZE).rgb*phosphor(pixel+off);
		}
		c=mix(c*phosphor(pixel),glow*.125,.09);
		vec3 bloom=vec3(0.);
		float total=0.;
		for(int i=-4;i<=4;i++){
			float w=exp(-float(i*i)/8.);
			bloom+=texture(horizontal,UV+vec2(0.,float(i)*1.3*TEXTURE_PIXEL_SIZE.y)).rgb*w;
			total+=w;
		}
		c=1.-(1.-clamp(c,vec3(0.),vec3(1.)))*(1.-bloom*(.96*.82/total));
		c*=1.-.11*smoothstep(.18,.72,length((UV-.5)*vec2(1.05,1.)));
		c=pow(max(c,vec3(0.)),vec3(1./2.2));
		c=overlay(c,UV,1./TEXTURE_PIXEL_SIZE);
	}
	COLOR=vec4(c,1.);
}
