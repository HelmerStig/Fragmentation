shader_type canvas_item;
render_mode unshaded;
void fragment(){
	vec3 col=vec3(0.);
	float total=0.;
	for(int i=-4;i<=4;i++){
		float w=exp(-float(i*i)/8.);
		col+=texture(TEXTURE,UV+vec2(float(i)*1.2*TEXTURE_PIXEL_SIZE.x,0.)).rgb*w;
		total+=w;
	}
	COLOR=vec4(col/total,1.);
}
