shader_type spatial;
global uniform float stage_time;
render_mode unshaded, cull_disabled, depth_draw_never;
uniform sampler2D shape : filter_linear_mipmap,repeat_disable;
uniform vec4 crop=vec4(0.,0.,1.,1.);
uniform float opacity;
uniform bool soft;
uniform bool particle;
uniform float wind;
uniform bool night;
uniform sampler2D heights : filter_nearest,repeat_disable;
uniform vec4 grid;
float floor_y(vec2 xz){
	vec2 p=(xz-grid.xy)/grid.zw;
	vec2 step_uv=1./vec2(textureSize(heights,0));
	vec2 uv=(floor(p)+.5)*step_uv;
	vec2 f=fract(p);
	float a=textureLod(heights,uv,0.).r;
	float b=textureLod(heights,uv+vec2(step_uv.x,0.),0.).r;
	float c=textureLod(heights,uv+vec2(0.,step_uv.y),0.).r;
	float d=textureLod(heights,uv+step_uv,0.).r;
	return f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);
}
void vertex(){
	if(wind>0.){
		float p=dot(MODEL_MATRIX[3].xz,vec2(.9,.6));
		VERTEX.x+=(.66*sin(stage_time*1.65+p)+.25*sin(stage_time*.83+p*.42)+.13*sin(stage_time*3.25+p*2.15))*wind*VERTEX.y;
	}
	if(!particle){
		vec3 pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
		pos.y=floor_y(pos.xz)+.009;
		VERTEX=(inverse(MODEL_MATRIX)*vec4(pos,1.)).xyz;
	}
}
void fragment(){
	float r=length(UV*2.-1.);
	if(particle){
		ALBEDO=COLOR.rgb;
		float falloff=pow(max(0.,1.-r*r),2.);
		if(night && COLOR.r>.9) falloff=1.-smoothstep(.38,1.,r);
		ALPHA=COLOR.a*falloff;
	}else{
		ALBEDO=night?vec3(.012,.009,.018):vec3(.19,.084,.03);
		ALPHA=opacity*(soft?1.-smoothstep(.17,1.,r):texture(shape,mix(crop.xy,crop.zw,UV)).a*mix(.32,1.,UV.y));
	}
}
