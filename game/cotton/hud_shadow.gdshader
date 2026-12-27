shader_type canvas_item;
render_mode unshaded;

// Soft Gaussian-blurred dark drop shadow for HUD bars and timer pod.
uniform float blur = 0.16;
uniform float opacity = 0.78;
uniform float slant_dir = 0.0;

void fragment() {
	vec2 uv = UV;
	float u = uv.x + (0.5 - uv.y) * 0.035 * slant_dir;
	vec2 half_box = vec2(0.5 - blur, 0.5 - blur * 1.6);
	vec2 d = abs(vec2(u, uv.y) - 0.5) - half_box;
	float dist = length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
	float softness = max(0.001, blur);
	float a = (1.0 - smoothstep(-softness * 0.35, softness * 1.15, dist));
	a = pow(clamp(a, 0.0, 1.0), 1.45) * opacity;
	COLOR = vec4(0.0, 0.0, 0.0, a);
}
