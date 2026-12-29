shader_type canvas_item;
render_mode unshaded;
uniform sampler2D horizontal : filter_linear,repeat_disable;
uniform bool crt=true;
uniform bool paused=false;

// Active villa-arduino LCD preset from demo-moves/crt-presets.js.
vec3 phosphor(vec2 pixel){
	vec2 cell=vec2(6.5/3.,6.5);
	vec2 local=abs(mod(pixel,cell)-cell*.5);
	vec2 half_size=cell*vec2(.46,.43)*.11;
	vec2 edge=1.-smoothstep(half_size*.43,half_size,local);
	float channel=mod(floor(pixel.x/cell.x),3.);
	return vec3(.96)+6.15*edge.x*edge.y*vec3(float(channel<.5),float(channel==1.),float(channel>1.5));
}

#include "res://cotton/crt_overlay.gdshaderinc"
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
		float bloom_gain = paused ? .22 : (.96*.82);
		c=1.-(1.-clamp(c,vec3(0.),vec3(1.)))*(1.-bloom*(bloom_gain/total));
		c*=1.-.11*smoothstep(.18,.72,length((UV-.5)*vec2(1.05,1.)));
		// Undo the linear shadow segment from air.gdshader below 25% brightness.
		c=min(c/.189465,pow(max(c,vec3(0.)),vec3(1./2.2)));
		if(paused){
			c=clamp(c*1.04,vec3(0.),vec3(1.));
		}
		c=overlay(c,UV,1./TEXTURE_PIXEL_SIZE);
	}
	COLOR=vec4(c,1.);
}
