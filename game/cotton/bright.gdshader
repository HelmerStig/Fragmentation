shader_type canvas_item;
render_mode unshaded;
void fragment(){
	vec3 c=texture(TEXTURE,UV).rgb;
	COLOR=vec4(c*smoothstep(.56,.71,dot(c,vec3(.2126,.7152,.0722))),1.);
}
