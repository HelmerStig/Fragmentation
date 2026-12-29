shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
float hash(vec2 p){
	vec3 p3=fract(vec3(p.xyx)*.1031);
	p3+=dot(p3,p3.yzx+33.33);
	return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
	vec2 i=floor(p),f=fract(p);
	f=f*f*(3.-2.*f);
	return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float smoke(vec2 p){
	float v=0.;
	float w=.56;
	for(int i=0;i<5;i++){
		v+=w*noise(p);
		p=mat2(vec2(1.7,1.3),vec2(-1.3,1.7))*p+17.5;
		w*=.47;
	}
	return v;
}
void fragment(){
	vec2 p=UV*vec2(2.,1.);
	float t=TIME;
	float f=smoke(p*vec2(6.,9.)+vec2(-t*.055,t*.09));
	float h=p.y+.15*f;
	vec3 col=mix(vec3(.027,.024,.085),vec3(.69,.143,.073),smoothstep(.15,.79,h));
	col*=.38+f*1.1;
	for(int j=0;j<3;j++){
		float layer=float(j);
		float u=p.x*(62.-layer*16.)+23.4*layer;
		float n=hash(vec2(floor(u),layer));
		float x=fract(u);
		float roof=.47+.12*layer-.19*n*n-.09*noise(vec2(u*.18,layer));
		float line=p.y-roof;
		float mask=step(.024,x)*step(0.,line);
		float aerial=step(abs(x-.35),.018)*step(-.06*n,line);
		float heat=pow(noise(vec2(p.x*19.+layer+f*.42,4.)),3.)*.92;
		col+=vec3(1.,.29,.045)*heat*exp(-abs(line)*12.);
		vec3 wall=mix(vec3(.32,.096,.105),vec3(.035,.023,.06),layer*.48);
		wall*=(.55+.45*n)*(.64+.36*step(.22,x));
		vec2 grid=vec2(x*9.,line*140.);
		vec2 cell=fract(grid);
		float lit=hash(floor(grid)+vec2(floor(u)*31.,layer*48.));
		wall+=vec3(1.,.47,.16)*step(.76,lit)*lit*step(.42,cell.x)*step(.66,cell.y)*(.24+.62*n);
		col=mix(col,wall,max(mask,aerial));
		if(n>.53) col+=vec3(1.,.048,.01)*exp(-length(vec2((x-.35)*.034,line+.06*n))*480.)*smoothstep(.15,.7,sin(t*3.+n*31.));
	}
	float fuel=smoothstep(.32,.84,noise(vec2(p.x*21.+f*1.3,5.)));
	vec2 q=vec2(p.x*42.,p.y*9.+t*.6);
	float fire=smoke(q+vec2(1.9*f,0.));
	float burn=smoothstep(.5,.8,p.y+.62*fire-.23)*fuel;
	col+=vec3(1.,.18,.016)*burn*1.35;
	col+=vec3(1.,.56,.075)*smoothstep(.58,1.,burn+fire*.44);
	col=mix(col,vec3(.06,.046,.09),smoothstep(.36,.75,f)*.74);
	col*=.66+.34*smoothstep(.05,.35,abs(abs(p.x-1.)-.42));
	ALBEDO=col;
}
