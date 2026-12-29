shader_type canvas_item;
render_mode unshaded;
uniform sampler2D screen : hint_screen_texture, filter_nearest, repeat_disable;
uniform bool paused = false;
#include "res://cotton/crt_overlay.gdshaderinc"

void fragment(){
	vec3 c = texture(screen, SCREEN_UV).rgb;
	COLOR = vec4(overlay(c, SCREEN_UV, 1.0 / SCREEN_PIXEL_SIZE), 1.0);
}
