shader_type canvas_item;
render_mode unshaded, blend_add;

// Inspired by wedoo-fighters-godot/alberto_titan_shockwave.gdshader:
// Dual-band supersonic shockwave ring with razor-sharp white leading edge.
uniform float progress : hint_range(0.0, 1.0) = 0.0;
uniform vec4 primary_col : source_color = vec4(1.0, 0.78, 0.26, 1.0);
uniform vec4 accent_col : source_color = vec4(0.65, 0.90, 1.0, 1.0);

void fragment() {
	vec2 p = (UV - 0.5) * 2.0;
	float r = length(p);
	float ring_r = 0.16 + progress * 0.78;
	float outer_band = smoothstep(0.16, 0.0, abs(r - ring_r));
	float inner_band = smoothstep(0.09, 0.0, abs(r - ring_r * 0.70));
	float edge = smoothstep(0.045, 0.0, abs(r - ring_r));
	float fade = pow(1.0 - progress, 1.25);
	vec3 col = primary_col.rgb * outer_band + accent_col.rgb * inner_band * 0.85 + vec3(1.0) * edge * 0.9;
	float alpha = clamp((outer_band + inner_band * 0.7) * fade, 0.0, 1.0);
	COLOR = vec4(col, alpha);
}
