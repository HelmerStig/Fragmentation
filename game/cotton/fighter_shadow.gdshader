shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, fog_disabled;

uniform sampler2D sheet : filter_linear, repeat_disable;
uniform vec4 region;
uniform float opacity;
uniform bool contact;
uniform float back_contact = 0.0;
uniform float frame_y = 0.;
uniform float density;

void vertex() {
	// Stretch only the contact pass under the visible soles (rows 405–410).
	// MODEL_MATRIX[0] spans one 512 px frame in world units.
	if (contact) {
		float row = UV.y * 512.0 + frame_y;
		float overlap = clamp((row-366.0)/39.0,0.0,1.0);
		VERTEX.z += overlap * length(MODEL_MATRIX[0].xyz) * (9.0/512.0);
	}
}

void fragment() {
	float alpha = texture(sheet,region.xy+UV*region.zw).a;
	float body = 0.0;
	if (back_contact > 0.0) {
		vec2 d = (UV - vec2(.5,.75)) / vec2(.35,.17);
		body = back_contact * (1.0 - smoothstep(.32,1.0,length(d)));
	}
	if (alpha < .25 && body < .001) discard;
	float h = clamp(1.0-(UV.y*512.0+frame_y)/412.0,0.0,1.0);
	float fog = 1.0-exp(-pow(length(VERTEX)*density,1.65));
	float fade = mix(1.0,.32,h)*(1.0-.85*fog);
	if (contact) fade *= 1.0-smoothstep(.04,.23,h);
	ALBEDO = vec3(.03,.02,.02);
	ALPHA = max(alpha*opacity*fade,body*.84);
}
