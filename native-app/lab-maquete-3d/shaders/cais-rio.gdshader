shader_type spatial;
render_mode unshaded, cull_disabled;

uniform sampler2D earth : source_color, filter_linear_mipmap, repeat_enable;
uniform bool integrated = false;
varying vec3 world_point;

void vertex() {
	world_point = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = world_point.xz;
	float shore = COLOR.r;
	vec3 bed = texture(earth, p * vec2(0.52, 0.88)).rgb;
	if (integrated) {
		float fold = sin(p.x * 9.6 + p.y * 3.4 + COLOR.b * 2.1);
		float crest = max(fold, 0.0);
		float shimmer = crest * crest * crest * (0.07 + shore * 0.24);
		vec3 canal = mix(vec3(0.035, 0.186, 0.217), vec3(0.060, 0.281, 0.284), COLOR.g);
		vec3 submerged = bed * vec3(0.61, 0.87, 0.66) + vec3(0.038, 0.12, 0.106);
		ALBEDO = mix(canal, submerged, shore * 0.87) + shimmer * vec3(0.064, 0.115, 0.10);
	} else {
		float flow = sin(p.x * 7.7 + sin(p.y * 1.25) * 1.54 + sin(p.y * 2.6) * 0.42);
		float cross_ripple = sin(p.x * 16.8 - p.y * 4.9 + sin(p.y * 3.3) * 1.6);
		float caustics = pow(max(flow * cross_ripple, 0.0), 5.0) * shore;
		float cloud = sin(p.y * 1.06 + sin(p.x * 1.75) * 1.8);
		vec3 current = mix(vec3(0.026, 0.162, 0.184), vec3(0.063, 0.293, 0.292), 0.55 + cloud * 0.22);
		vec3 shelf = mix(vec3(0.103, 0.35, 0.29), bed * vec3(0.83, 1.05, 0.84), shore * 0.70);
		vec3 water = mix(current, shelf, shore);
		float glint = smoothstep(0.92, 1.0, sin(p.y * 18.0 + sin(p.x * 2.3) * 1.28)) *
			smoothstep(0.42, 0.92, sin(p.x * 6.1 + p.y * 2.7));
		ALBEDO = water + caustics * vec3(0.10, 0.17, 0.12) + glint * vec3(0.012, 0.029, 0.034);
	}
}
