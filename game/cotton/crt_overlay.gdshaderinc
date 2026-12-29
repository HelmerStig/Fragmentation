// The web stage composites its CSS grille and glass after the WebGL pass.
vec3 overlay(vec3 c,vec2 p,vec2 size){
	vec2 px=floor(p*size);
	float stripe=mod(px.x,3.);
	if(stripe<1.)c=mix(c,vec3(255,45,30)/255.,.085);
	else if(stripe<2.)c=mix(c,vec3(35,255,90)/255.,.05);
	else c=mix(c,vec3(45,85,255)/255.,.085);
	float line=mod(px.y,4.);
	if(line<1.)c=mix(c,vec3(5,3,12)/255.,.28);
	else if(line<2.)c=mix(c,vec3(230,241,255)/255.,.04);
	float vignette=clamp((length((p-.5)*1.414214)-.26)/.74,0.,1.);
	c=mix(c,vec3(10,5,18)/255.,.52*vignette);
	vec2 margin=min(p,1.-p)*size;
	float d=min(margin.x,margin.y);
	c=mix(c,vec3(5,2,12)/255.,.48*exp(-d/14.));
	c=mix(c,vec3(0.),.82*exp(-d/1.5));
	vec2 ray=size*vec2(.819152,.573576);
	float glass=max(0.,1.-dot(p,ray)/(.38*(ray.x+ray.y)));
	c=mix(c,vec3(224,239,255)/255.,(paused?.025:.095)*glass);
	return mix(c,vec3(220,235,255)/255.,.12*(1.-step(1.,d)));
}

