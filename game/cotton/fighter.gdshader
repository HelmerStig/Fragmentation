shader_type canvas_item;
render_mode unshaded;

uniform bool night;
uniform float rush;
uniform bool exhausted;
uniform float facing = 1.0;
uniform bool grounded = false;
uniform float frame_y = 0.;
uniform bool chain = false;
uniform vec4 flame;
uniform float side = -0.95;
uniform vec3 key = vec3(0.72, 0.504, 0.1872);
varying vec2 local_pos;

void vertex() {
	// Centered 512 px frame. Keep illumination in screen space on side switches.
	vec2 pos=chain ? VERTEX*2.+vec2(256.,-64.) : VERTEX;
	local_pos = vec2(pos.x*facing, -pos.y)/512.0 + vec2(0.0,0.5);
}

uniform bool silhouette;
uniform bool alternate = false;
void fragment() {
	vec3 ambient = night ? vec3(.34,.38,.50) : vec3(.60,.44,.30);
	vec3 fill = night ? vec3(.36,.50,.78) : vec3(.64,.50,.38);
	float h = local_pos.y-frame_y/512.;
	float luma = dot(COLOR.rgb,vec3(.299,.587,.114));
	float contrast = mix(1.0,night ? 1.32 : 1.26,smoothstep(.23,.43,h));
	vec3 col = clamp((COLOR.rgb-.5)*contrast+.5,0.0,1.0);
	if(chain) col*=vec3(.86,.76,.66);
	float grad = clamp(.5+local_pos.x*side*1.9,0.0,1.0);
	float mask = smoothstep(.22,.88,luma);
	vec3 lit = col*ambient + col*key*(.28+.72*grad)*(.55+.45*smoothstep(.05,.85,h));
	lit += key*mask*pow(grad,1.6)*.42;
	lit += fill*mask*smoothstep(.45,.95,h)*(1.0-.65*grad)*.48;
	vec2 step_uv = TEXTURE_PIXEL_SIZE*(chain?1.152:2.304);
	vec2 dx = vec2(step_uv.x*facing,0.0);
	float left = 1.0-texture(TEXTURE,UV-dx).a;
	float right = 1.0-texture(TEXTURE,UV+dx).a;
	float top = 1.0-texture(TEXTURE,UV-vec2(0.0,step_uv.y)).a;
	float weight = .5+.5*side;
	lit += mix(left,right,weight)*key*.38 + max(top,mix(right,left,weight))*fill*.26;
	COLOR.rgb = lit*mix(.82,1.0,smoothstep(.18,.42,h));
	if(flame.z>0.){
		float unit=min(1./(SCREEN_PIXEL_SIZE.x*1280.),1./(SCREEN_PIXEL_SIZE.y*720.));
		vec2 d=flame.xy-(SCREEN_UV-vec2(.5,.85))/SCREEN_PIXEL_SIZE/unit;
		// Demo gradients in 768px artwork coordinates, scaled to the fighting lane.
		float radius=mix(245.,475.,flame.w)*.74;
		float distance_px=length(d);
		float core=1.-clamp((distance_px-74.*flame.w)/(radius-74.*flame.w),0.,1.);
		float falloff=1.-smoothstep(0.,radius+175.,distance_px);
		float edge=mix(left,right,smoothstep(-50.,50.,d.x));
		vec3 fire=mix(vec3(1.,.388,0.),vec3(1.,.463,0.),flame.w);
		float reflectance=smoothstep(.04,.78,luma);
		COLOR.rgb=mix(COLOR.rgb,fire,core*flame.z*(.14+.62*reflectance));
		float glow=flame.z*falloff*(.10+.59*reflectance+.64*edge);
		COLOR.rgb+=glow*vec3(1.,.43,.07)*(1.-COLOR.rgb);
	}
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
	if(rush>0.){
		vec2 trail=vec2(TEXTURE_PIXEL_SIZE.x*8.*facing,0.);
		float edge=1.-texture(TEXTURE,UV+trail).a;
		COLOR.rgb+=rush*vec3(.07,1.,.45)*(.12+edge*.94);
	}
	if(alternate) COLOR.rgb=COLOR.bgr*vec3(.55,1.1,1.55)+vec3(.02,.07,.17);
	if(exhausted) COLOR.rgb=mix(COLOR.rgb,vec3(dot(COLOR.rgb,vec3(.299,.587,.114))),.54);
	if(silhouette) COLOR.rgb=vec3(.99,.88,.68);
}
