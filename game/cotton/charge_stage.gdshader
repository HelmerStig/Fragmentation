shader_type canvas_item;
render_mode unshaded;
uniform sampler2D scene : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform vec2 focus;
uniform vec3 tint;
uniform float time_s;
uniform float strength;
uniform float peak;
uniform bool fire;

void fragment(){
	vec2 uv=SCREEN_UV;
	vec2 d=uv-focus;
	vec2 q=d*vec2(SCREEN_PIXEL_SIZE.y/SCREEN_PIXEL_SIZE.x,1.);
	float dist=length(q);
	float smoke=sin(uv.y*23.+time_s*8.+sin(uv.x*9.-time_s*5.)*2.);
	float wave=sin(dist*46.+time_s*36.);
	vec2 bend=fire ? vec2(sin(uv.y*110.+time_s*26.+smoke),smoke)*.003 : d*wave*.014;
	vec2 p=uv+bend*strength;
	float lod=max(0.,log2(1./(SCREEN_PIXEL_SIZE.y*180.)))*strength;
	vec2 ray=d*(.012*strength+.039*peak);
	vec3 col=textureLod(scene,p,lod).rgb*.4;
	col+=.2*(textureLod(scene,p-ray,lod).rgb+textureLod(scene,p+ray,lod).rgb+textureLod(scene,p-2.*ray,lod).rgb);
	float lum=dot(col,vec3(.2126,.7152,.0722));
	col=mix(col,vec3(lum),.65*strength);
	float falloff=exp(-dist*4.);
	col*=1.-strength*(.68+.21*smoothstep(.22,.88,dist));
	col+=tint*strength*(falloff*(.56+.42*peak)+.15*exp(-abs(q.y-.31)*47.-abs(q.x)*5.));
	if(fire){
		float haze=.5+.5*sin(18.*uv.y+smoke+sin(uv.x*12.-time_s*8.));
		col*=1.-.42*haze*strength;
	}
	COLOR=vec4(col,1.);
}
