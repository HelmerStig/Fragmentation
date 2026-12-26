shader_type spatial;
global uniform float stage_time;
render_mode unshaded,cull_disabled,depth_draw_never;
uniform sampler2D atlas : filter_linear_mipmap,repeat_disable;
varying float opacity;
uniform bool focused;
varying float softness;
void vertex(){
	softness=1.-exp(-.095*max(-MODEL_MATRIX[3].z-1.6,0.));
	float phase=INSTANCE_CUSTOM.y;
	float frame=mod(floor(stage_time*INSTANCE_CUSTOM.x+phase),12.);
	if(INSTANCE_CUSTOM.z>.5) UV.x=1.-UV.x;
	UV=(UV+vec2(mod(frame,4.),floor(frame/4.)))/vec2(4.,3.);
	opacity=INSTANCE_CUSTOM.w;
	float pulse=.92+.14*sin(stage_time*11.+phase*3.1);
	VERTEX.xy*=vec2(pulse,.4+.66*pulse);
	float draft=sin(stage_time*3.1+MODEL_MATRIX[3].x*1.7)+.42*sin(stage_time*7.7+MODEL_MATRIX[3].y*4.8);
	VERTEX.x+=draft*VERTEX.y*.115*length(MODEL_MATRIX[1].xyz)/length(MODEL_MATRIX[0].xyz);
}
void fragment(){
	vec4 tex=texture(atlas,UV,focused?softness*1.44:0.);
	if(tex.a<.08) discard;
	ALBEDO=tex.rgb*vec3(1.05,.85,.64)*1.17;
	ALPHA=tex.a*opacity;
}
