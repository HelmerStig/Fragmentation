shader_type canvas_item;
render_mode unshaded;

// Neon 2D materic portrait frame with dark glass backing, neon rim, hit flash, super glow, and KO desaturation.
uniform bool mirror = false;
uniform float time_s = 0.0;
uniform float flash = 0.0;
uniform float super_glow = 0.0;
uniform float ko = 0.0;
uniform float dizzy = 0.0;
uniform vec4 col_frame : source_color = vec4(0.2, 1.0, 0.33, 1.0);
uniform vec4 col_bg : source_color = vec4(0.0, 0.35, 0.12, 1.0);

void fragment() {
	vec2 uv = UV;
	float slant = (0.5 - uv.y) * 0.10 * (mirror ? -1.0 : 1.0);
	float u = uv.x + slant;
	float mask = step(0.0, u) * step(u, 1.0);

	float bx = min(u, 1.0 - u);
	float by = min(uv.y, 1.0 - uv.y);
	float is_border = 1.0 - step(0.045, bx) * step(0.045, by);

	// Smoked dark-glass backing with subtle diagonal neon gradient
	float scan = 0.92 + 0.08 * sin(uv.y * 80.0);
	float grad = smoothstep(0.0, 1.0, 1.0 - uv.y * 0.7 + (mirror ? (1.0 - u) : u) * 0.3);
	vec3 bg = mix(vec3(0.02, 0.025, 0.06), col_bg.rgb * 0.55, grad * (0.55 + 0.45 * super_glow)) * scan;

	vec2 tex_uv = vec2(mirror ? (1.0 - uv.x) : uv.x, uv.y);
	vec4 tex = texture(TEXTURE, tex_uv);
	vec3 fg = tex.rgb;
	if (ko > 0.01) {
		float lum = dot(fg, vec3(0.299, 0.587, 0.114));
		fg = mix(fg, vec3(lum) * 0.48, ko);
	}
	if (dizzy > 0.01) {
		float pulse = 0.5 + 0.5 * sin(time_s * 14.0);
		fg = mix(fg, vec3(1.0, 0.78, 0.15), dizzy * 0.28 * pulse);
	}
	fg += mix(vec3(1.0, 0.2, 0.15), vec3(1.0), 0.55) * flash * 0.85;
	fg += col_frame.rgb * super_glow * 0.22;

	vec3 inner = mix(bg, fg, tex.a);
	float spec = smoothstep(0.32, 0.04, uv.y) * 0.14;
	inner += col_frame.rgb * spec;

	float fp = 0.90 + 0.18 * sin(time_s * (super_glow > 0.05 ? 16.0 : 5.0));
	vec3 border_col = col_frame.rgb * (fp + 0.65 * super_glow);
	if (ko > 0.5) border_col *= 0.38;

	vec3 col = mix(inner, border_col, is_border);
	COLOR = vec4(clamp(col, 0.0, 1.35), mask * mix(0.92, 1.0, max(is_border, tex.a)));
}
