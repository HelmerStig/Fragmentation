shader_type canvas_item;
render_mode unshaded;
uniform float elapsed;
uniform bool logo_visible = true;
uniform vec4 tint : source_color;

void fragment(){
	vec2 size = 1. / SCREEN_PIXEL_SIZE;
	vec2 p = (SCREEN_UV-.5)*size/min(size.x/1280.,size.y/720.);
	if(logo_visible && p.y < -32. && p.y > -135. && abs(p.x)<395.){
		float d = abs(p.x+.36*(p.y+80.)+470.-mod(elapsed,2.7)*870.);
		float sheen = 1.-smoothstep(0.,95.,d);
		float core = 1.-smoothstep(0.,19.,d);
		float face = smoothstep(.8,1.,min(COLOR.r,COLOR.b));
		vec3 metal = mix(tint.rgb,vec3(1.),.61+.28*smoothstep(-95.,-76.,p.y));
		COLOR.rgb *= mix(vec3(1.),metal,face);
		float mask = smoothstep(.2,.8,max(COLOR.r,COLOR.b))*(1.-smoothstep(41.,53.,abs(p.y+83.)));
		COLOR.rgb += mask*(sheen*.36+core*.7)*mix(tint.rgb,vec3(1.),.68);
	}
}
