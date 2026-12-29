// Shared display-space pass for stages, menus and loading screens.
vec3 overlay(vec3 c,vec2 p,vec2 size){
	// Anchor black and white. Restore the light lost to the grille and scanlines.
	c=clamp(c,0.,1.);
	c+=c*(1.-c)*(.80*c-.23);
	vec2 px=floor(p*size);
	float stripe=mod(px.x,3.);
	// Modulate emitted light instead of tinting even completely black pixels.
	if(stripe<1.)c*=vec3(1.09,.96,.96);
	else if(stripe<2.)c*=vec3(.96,1.09,.96);
	else c*=vec3(.96,.96,1.09);
	float line=mod(px.y,4.);
	c*=line<1. ? .83 : 1.14;
	float vignette=clamp((length((p-.5)*1.414214)-.26)/.74,0.,1.);
	c*=1.-.15*vignette;
	vec2 margin=min(p,1.-p)*size;
	float d=min(margin.x,margin.y);
	c*=1.-.25*exp(-d/14.);
	c=mix(c,vec3(0.),.82*exp(-d/1.5));
	vec2 ray=size*vec2(.819152,.573576);
	float glass=max(0.,1.-dot(p,ray)/(.38*(ray.x+ray.y)));
	c+=vec3(.88,.94,1.)*(paused?.025:.07)*glass*smoothstep(0.,.6,max(c.r,max(c.g,c.b)));
	return clamp(c,0.,1.);
}

