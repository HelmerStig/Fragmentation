shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled, depth_draw_never, depth_test_disabled;
uniform sampler2D scene_color : hint_screen_texture, filter_linear, repeat_disable;
uniform sampler2D scene_depth : hint_depth_texture, filter_nearest, repeat_disable;

void vertex(){
	POSITION=vec4(VERTEX.xy,1.,1.);
}

void fragment(){
	float depth=textureLod(scene_depth,SCREEN_UV,0.).r;
	vec3 ndc=vec3(SCREEN_UV,depth)*2.-1.;
	#if CURRENT_RENDERER != RENDERER_COMPATIBILITY
	ndc.z=depth;
	#endif
	vec4 point=INV_VIEW_MATRIX*INV_PROJECTION_MATRIX*vec4(ndc,1.);
	// The fighters stand on world Z=0, even when the camera moves.
	float z=point.z/point.w;
	float far_blur=1.-exp(-.095*max(-z-1.6,0.));
	float near_blur=smoothstep(1.5,4.4,z);
	float radius=.9*(4.8*far_blur+3.1*near_blur)*VIEWPORT_SIZE.y/1080.;
	vec3 col=textureLod(scene_color,SCREEN_UV,0.).rgb;
	if(radius>.05){
		vec2 step_uv=radius/VIEWPORT_SIZE;
		vec2 d=vec2(1.,0.);
		vec3 sum=col*2.;
		for(int i=0;i<12;i++){
			float r=sqrt((float(i)+.5)/12.);
			sum+=textureLod(scene_color,SCREEN_UV+d*step_uv*r,0.).rgb;
			d=mat2(vec2(-.73737,.67549),vec2(-.67549,-.73737))*d;
		}
		col=sum/14.;
	}
	ALBEDO=col;
}
