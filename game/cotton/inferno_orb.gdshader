shader_type canvas_item;
render_mode unshaded, blend_add;

// Inspired by wedoo-fighters-godot/oscar_flame.gdshader & demo-moves/inferno.js:
// Pixel-textured turbulent inferno orb with swirling core, pulse, and detonation ring.
uniform float age = 0.0;
uniform float strength = 0.0;
uniform float pulse = 0.0;
uniform float burst = 0.0;

float hash(vec2 p) {
	p = fract(p * vec2(0.1031, 0.11369));
	p += dot(p, p.yx + 19.19);
	return fract((p.x + p.y) * p.x);
}

float noise2(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

void fragment() {
	vec2 uv = floor(UV * 112.0) / 112.0;
	vec2 p = (uv - 0.5) * 2.0;
	float r = length(p);
	float ang = atan(p.y, p.x);
	vec2 swirl = vec2(ang * 1.6 + age * 4.5, r * 4.5 - age * 7.5);
	float n = noise2(swirl) * 0.62 + noise2(swirl * 2.2 - age * 3.0) * 0.38;
	float core_r = 0.56 + 0.14 * pulse - burst * 0.42;
	float heat = (1.12 - r / max(0.18, core_r)) + (n - 0.45) * 0.65;
	float ring = smoothstep(0.16, 0.0, abs(r - (0.28 + burst * 0.70))) * step(0.001, burst) * (1.0 - burst * 0.7);
	heat = max(heat * (1.0 - burst * 0.85), ring * 1.15);
	vec3 col = mix(vec3(0.92, 0.08, 0.01), vec3(1.0, 0.48, 0.03), smoothstep(0.08, 0.48, heat));
	col = mix(col, vec3(1.0, 0.96, 0.70), smoothstep(0.52, 0.92, heat));
	float alpha = smoothstep(0.04, 0.22, heat) * (1.0 - smoothstep(0.88, 1.0, r)) * strength;
	COLOR = vec4(col, clamp(alpha, 0.0, 1.0));
}
