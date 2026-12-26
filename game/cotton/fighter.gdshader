shader_type canvas_item;
render_mode unshaded;

uniform bool night;
uniform float facing = 1.0;
uniform bool grounded = false;
uniform float side = -0.95;
uniform vec3 key = vec3(0.72, 0.504, 0.1872);
varying vec2 local_pos;

void vertex() {
	// Centered 512 px frame. Keep illumination in screen space on side switches.
	local_pos = vec2(VERTEX.x*facing, -VERTEX.y)/512.0 + vec2(0.0,0.5);
}

void fragment() {
	vec3 ambient = night ? vec3(.34,.38,.50) : vec3(.60,.44,.30);
	vec3 fill = night ? vec3(.36,.50,.78) : vec3(.64,.50,.38);
	float h = local_pos.y;
	float luma = dot(COLOR.rgb,vec3(.299,.587,.114));
	float contrast = mix(1.0,night ? 1.32 : 1.26,smoothstep(.23,.43,h));
	vec3 col = clamp((COLOR.rgb-.5)*contrast+.5,0.0,1.0);
	float grad = clamp(.5+local_pos.x*side*1.9,0.0,1.0);
	float mask = smoothstep(.22,.88,luma);
	vec3 lit = col*ambient + col*key*(.28+.72*grad)*(.55+.45*smoothstep(.05,.85,h));
	lit += key*mask*pow(grad,1.6)*.42;
	lit += fill*mask*smoothstep(.45,.95,h)*(1.0-.65*grad)*.48;
	vec2 step_uv = TEXTURE_PIXEL_SIZE*2.304;
	vec2 dx = vec2(step_uv.x*facing,0.0);
	float left = 1.0-texture(TEXTURE,UV-dx).a;
	float right = 1.0-texture(TEXTURE,UV+dx).a;
	float top = 1.0-texture(TEXTURE,UV-vec2(0.0,step_uv.y)).a;
	float weight = .5+.5*side;
	lit += mix(left,right,weight)*key*.38 + max(top,mix(right,left,weight))*fill*.26;
	COLOR.rgb = lit*mix(.82,1.0,smoothstep(.18,.42,h));
	// Bridge the gap under each sole in screen space, independent of perspective.
	float row = (1.0-h)*512.0;
	if (grounded && row > 399.0 && row < 418.0 && COLOR.a < 1.0) {
		float contact = 0.0;
		for (int i=1;i<=9;i++) {
			float a = texture(TEXTURE,UV-vec2(0.0,float(i)*TEXTURE_PIXEL_SIZE.y)).a;
			contact = max(contact,a*(1.0-smoothstep(4.0,10.0,float(i))));
		}
		float shadow = contact*.72*(1.0-COLOR.a)*(1.0-smoothstep(412.0,418.0,row));
		COLOR.rgb = (COLOR.rgb*COLOR.a+vec3(.03,.02,.02)*shadow)/max(.0001,COLOR.a+shadow);
		COLOR.a += shadow;
	}
}
