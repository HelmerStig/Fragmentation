shader_type canvas_item;
render_mode unshaded;

// Generalized 2D materic neon energy bar shader (stage-agnostic, CRT-bloom friendly).
uniform float fill : hint_range(0.0, 1.0) = 1.0;
uniform float trail : hint_range(0.0, 1.0) = 1.0;
uniform float segments = 1.0;
uniform float time_s = 0.0;
uniform float danger = 0.0;
uniform float flash = 0.0;
uniform float ready_glow = 0.0;
uniform bool mirror = false;
uniform vec4 col_low : source_color = vec4(0.0, 0.72, 1.0, 1.0);
uniform vec4 col_high : source_color = vec4(0.28, 1.0, 0.78, 1.0);
uniform vec4 col_trail : source_color = vec4(1.0, 0.92, 0.65, 1.0);
uniform vec4 col_frame : source_color = vec4(0.35, 0.92, 1.0, 1.0);

void fragment() {
	vec2 uv = UV;
	// Angled arcade parallelogram bevel
	float slant = (0.5 - uv.y) * 0.035 * (mirror ? -1.0 : 1.0);
	float u = uv.x + slant;
	float edge_mask = step(0.0, u) * step(u, 1.0);
	float prog = mirror ? (1.0 - u) : u;

	// Outer border / smoked glass chamber
	float border_x = min(u, 1.0 - u);
	float border_y = min(uv.y, 1.0 - uv.y);
	float is_border = 1.0 - step(0.008, border_x) * step(0.09, border_y);

	// Subtle horizontal brushed-glass scanline texture
	float scan = 0.93 + 0.07 * sin(uv.y * 90.0);
	vec3 bg = vec3(0.03, 0.04, 0.09) * scan;

	// Energy plasma flow inside the filled region
	float wave = 0.5 + 0.5 * sin(prog * 22.0 - time_s * 7.5 + sin(uv.y * 12.0 + time_s * 3.0) * 1.4);
	float glint = pow(max(0.0, sin((prog - time_s * 0.55) * 6.28318)), 10.0) * (0.32 + 0.45 * ready_glow);
	vec3 fill_col = mix(col_low.rgb, col_high.rgb, clamp(prog * 0.85 + wave * 0.22, 0.0, 1.0));
	if (danger > 0.01) {
		float pulse = 0.5 + 0.5 * sin(time_s * 14.0);
		fill_col = mix(fill_col, vec3(1.0, 0.14, 0.24), danger * (0.45 + 0.55 * pulse));
	}
	fill_col += vec3(0.95, 0.98, 1.0) * glint;

	// Bright neon leading tip at the fill boundary
	float tip = smoothstep(0.028, 0.0, abs(prog - fill)) * step(0.01, fill) * step(fill, 0.995);
	fill_col += vec3(1.0, 0.98, 0.95) * tip * 0.85;

	// Glass top specular band + bottom inner shadow
	float spec = smoothstep(0.42, 0.08, uv.y) * 0.28;
	float shade = 0.72 + 0.28 * smoothstep(1.0, 0.55, uv.y);

	float in_fill = step(prog, fill);
	float in_trail = step(prog, trail) * (1.0 - in_fill);

	vec3 inner = bg;
	inner = mix(inner, col_trail.rgb * (0.85 + 0.15 * sin(time_s * 24.0)), in_trail);
	inner = mix(inner, fill_col * shade + vec3(spec), in_fill);

	// Segment dividers for multi-level Super bars
	if (segments > 1.5) {
		float seg_pos = fract(prog * segments);
		float notch = (1.0 - step(0.022, seg_pos)) + step(0.978, seg_pos);
		notch *= step(0.05, prog) * step(prog, 0.95);
		inner = mix(inner, vec3(0.02, 0.02, 0.05), clamp(notch, 0.0, 0.85));
	}

	// Neon tube frame with danger/ready boost
	float frame_pulse = 0.82 + 0.18 * sin(time_s * (danger > 0.01 ? 14.0 : 5.0));
	vec3 frame_col = col_frame.rgb * (frame_pulse + 0.55 * ready_glow);
	if (danger > 0.01) {
		frame_col = mix(frame_col, vec3(1.0, 0.2, 0.35), danger);
	}

	vec3 col = mix(inner, frame_col, is_border);
	col += vec3(1.0) * flash * 0.65;
	float alpha = edge_mask * mix(0.86, 1.0, max(is_border, max(in_fill, in_trail)));
	COLOR = vec4(col, alpha);
}
