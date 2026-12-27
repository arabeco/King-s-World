shader_type spatial;
render_mode unshaded;

uniform sampler2D soil : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D stone : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D ground_use : filter_linear, repeat_disable;
uniform float map_size = 66.0;
uniform bool largo = false;
varying vec3 land;
varying vec3 slope;

void vertex() {
	land = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	slope = normalize(MODEL_NORMAL_MATRIX * NORMAL);
}

void fragment() {
	vec2 p = land.xz;
	vec3 fine = texture(soil, p * vec2(0.38, 0.42)).rgb;
	vec3 cobble = texture(stone, p * vec2(0.45, 0.45)).rgb;
	vec2 border = (fine.rg - vec2(0.37, 0.48)) * 0.23;
	vec4 usage = texture(ground_use, (p + border) / map_size);
	float grain = dot(fine, vec3(0.25, 0.55, 0.20));
	float damp = COLOR.r;
	float worn = smoothstep(0.08, 0.85, usage.r + (grain - 0.34) * 0.32);
	float paved = smoothstep(0.24, 0.68, usage.g + (grain - 0.34) * 0.36);
	float broad = smoothstep(0.14, 0.85, COLOR.g);
	vec3 moss = mix(vec3(0.105, 0.22, 0.128), vec3(0.32, 0.385, 0.216), broad);
	vec3 turf = moss * (0.62 + grain * 1.05) + fine * vec3(0.24, 0.25, 0.13);
	vec3 dirt = vec3(0.36, 0.28, 0.18) * (0.70 + grain * 1.1);
	float sediment = smoothstep(0.21, 0.59, grain + 0.09 * sin(p.y * 3.8 + p.x * 2.5));
	vec3 shore = mix(vec3(0.29, 0.29, 0.20), vec3(0.53, 0.44, 0.31), sediment);
	vec3 surface = mix(turf, dirt, worn);
	surface = mix(surface, shore, damp * (1.0 - paved) * (0.77 + grain * 0.18));
	surface = mix(surface, cobble * vec3(0.97, 0.90, 0.78), paved);
	float sun = max(dot(normalize(slope), vec3(-0.54, 0.68, 0.50)), 0.0);
	vec3 light = mix(vec3(0.59, 0.72, 0.81), vec3(1.36, 1.24, 1.02), sun);
	if (largo) {
		float open_sky = 1.0 - smoothstep(3.4, 9.8, length((p - vec2(24.5, 15.8)) * vec2(0.94, 1.16)));
		float value = dot(surface, vec3(0.30, 0.57, 0.13));
		surface = mix(surface, value * vec3(1.05, 1.0, 0.90), paved * 0.43);
		light *= mix(vec3(0.72, 0.84, 0.94), vec3(1.08, 1.03, 0.95), open_sky);
	}
	vec3 occluded = surface * vec3(0.49, 0.59, 0.69);
	ALBEDO = mix(surface, occluded, max(usage.b * 0.85, usage.a * 0.45)) * light;
}
