shader_type canvas_item;
render_mode unshaded;

// Inspired by wedoo-fighters-godot/oscar_veil.gdshader:
// Full-screen atmospheric super backdrop with turbulent mist, radial focus glow, and shockwave blast.
uniform float seconds = 0.0;
uniform vec2 focus = vec2(0.5, 0.5);
uniform float aspect = 1.7778;
uniform float strength = 0.0;
uniform float pulse = 0.0;
uniform float blast = 0.0;
uniform bool fire = true;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float mist(vec2 p) {
	vec2 i = floor(p);
	vec2 f = smoothstep(vec2(0.0), vec2(1.0), fract(p));
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

uniform bool blackout;
void fragment() {
	vec2 p = (UV - focus) * vec2(aspect, 1.0);
	float r = length(p);
	vec2 q = p * (1.0 + pulse * 0.45 - blast * 0.55);
	q.y += seconds * (fire ? 0.34 : 0.22);
	q.x += (fire ? 0.16 : 0.24) * sin(6.0 * q.y + seconds * 1.4);
	float n = mist(q * 4.0);
	n = 0.55 * n + 0.30 * mist(q * 10.0 + n + seconds * 0.45) + 0.15 * mist(q * 24.0 - n);
	float glow = exp(-2.9 * r);
	float haze = smoothstep(0.24, 0.86, n) * (0.28 + 0.55 * UV.y + glow);
	vec3 base_col = fire ? vec3(0.035, 0.010, 0.018) : vec3(0.015, 0.022, 0.048);
	vec3 mist_col = fire ? vec3(0.52, 0.12, 0.03) : vec3(0.16, 0.26, 0.42);
	vec3 hot_col = fire ? vec3(1.0, 0.56, 0.16) : vec3(0.96, 0.76, 0.38);
	vec3 ring_col = fire ? vec3(1.0, 0.88, 0.55) : vec3(0.76, 0.94, 1.0);
	vec3 col = base_col + mist_col * haze;
	col += hot_col * glow * (0.22 + 0.48 * pulse + 1.15 * exp(-blast * 4.5) * step(0.001, blast));
	col += ring_col * exp(-40.0 * abs(r - blast * 0.92)) * (1.0 - blast) * step(0.001, blast);
	float alpha = clamp(strength * (0.58 + 0.24 * (1.0 - glow) + 0.18 * pulse), 0.0, 0.84);
	COLOR = blackout ? vec4(0.01,0.008,0.018,1.) : vec4(col, alpha);
}
