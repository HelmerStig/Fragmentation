shader_type canvas_item;
render_mode unshaded, blend_add;
uniform vec4 bounds;
uniform vec3 tint;
uniform float strength;
uniform float peak;
uniform float time_s;
uniform bool metal;
void fragment(){
	float a=texture(TEXTURE,UV).a;
	float pulse=.5+.5*sin(time_s*58.);
	float flash=1.-smoothstep(.012,.085,time_s);
	float rim=0.;
	float glow=0.;
	for(int i=0;i<10;i++){
		float angle=float(i)*.628319;
		vec2 step_uv=vec2(cos(angle),sin(angle))*TEXTURE_PIXEL_SIZE*(4.+peak*3.5+1.5*pulse);
		rim=max(rim,texture(TEXTURE,clamp(UV+step_uv,bounds.xy,bounds.zw)).a);
		glow+=texture(TEXTURE,clamp(UV+step_uv*3.,bounds.xy,bounds.zw)).a*.1;
	}
	float glint=metal ? pow(max(0.,cos(UV.y/TEXTURE_PIXEL_SIZE.y*.048+time_s*33.)),18.) : 0.;
	vec3 light=mix(tint,vec3(1.),clamp(.26+.55*peak+.22*glint+.65*flash,0.,1.));
	vec3 edge=light*rim*(1.-a)+tint*glow*.58*(1.-a);
	COLOR=vec4(edge+a*(flash*.75+peak*.21+glint*.54),max(strength,flash*.9));
}
