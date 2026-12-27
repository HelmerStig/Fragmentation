shader_type canvas_item;
render_mode unshaded,blend_add;

void fragment(){
	float shade=dot(COLOR.rgb,vec3(.3,.6,.1));
	float stripes=.76+.24*sin(FRAGCOORD.y*1.6);
	COLOR=vec4(mix(vec3(.01,.56,.18),vec3(.31,1.,.76),shade),COLOR.a*stripes);
}
