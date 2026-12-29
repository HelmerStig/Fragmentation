shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never;
uniform vec3 tint : source_color;
uniform float strength=1.;
void fragment(){
	float y=UV.y;
	float x=abs(UV.x-.5)*2.;
	float haze=1.-smoothstep(.0,.11+.89*y,x);
	float flare=exp(-length(vec2(x,y*3.))*5.);
	ALBEDO=tint;
	ALPHA=(haze*.24*(1.-y)+flare*.92)*strength;
}
