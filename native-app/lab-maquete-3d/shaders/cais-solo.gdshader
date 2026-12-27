shader_type spatial;
render_mode unshaded, cull_disabled;

uniform sampler2D earth : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D paving : source_color, filter_linear_mipmap, repeat_enable;
uniform bool integrated = false;
uniform vec3 sun_direction = vec3(-0.55, 0.71, 0.44);
varying vec3 world_point;
varying vec3 world_normal;

void vertex() {
	world_point = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	world_normal = normalize(MODEL_NORMAL_MATRIX * NORMAL);
}

void fragment() {
	vec2 p = world_point.xz;
	vec3 fine = texture(earth, p * vec2(0.42, 0.76)).rgb;
	vec3 broad = vec3(0.22, 0.21, 0.10);
	if (!integrated) {
		broad = texture(earth, vec2(-p.y, p.x) * vec2(0.148, 0.254) + vec2(0.47, 0.12)).rgb;
	}
	float damp = COLOR.r;
	float meadow = COLOR.g;
	vec3 silt = mix(vec3(0.37, 0.30, 0.19), vec3(0.18, 0.24, 0.16), damp);
	vec3 temperate = fine * vec3(0.72, 0.86, 1.12);
	vec3 grass = mix(temperate, vec3(0.135, 0.203, 0.101), 0.24);
	grass *= mix(vec3(0.76, 0.92, 0.95), vec3(1.16, 1.15, 0.94), meadow);
	grass += (broad - vec3(0.22, 0.21, 0.10)) * 0.28;
	vec3 material = mix(grass, mix(silt, fine, 0.44), damp * 0.72);
	if (integrated) {
		float grain = dot(fine, vec3(0.29, 0.58, 0.13));
		float worn = smoothstep(0.19, 0.77, COLOR.b + (grain - 0.25) * 0.49);
		float laid = smoothstep(0.26, 0.78, COLOR.a + (grain - 0.24) * 0.55);
		vec3 dry_ground = vec3(0.24, 0.171, 0.094) * 0.65 + fine * vec3(0.41, 0.36, 0.38);
		vec3 river_gravel = mix(silt, fine * vec3(0.84, 0.82, 0.69), 0.60);
		material = mix(material, mix(dry_ground, river_gravel, damp), worn * 0.94);
		if (laid > 0.005) {
			vec3 setts = texture(paving, p * vec2(0.38, 0.42)).rgb;
			setts *= mix(vec3(0.83, 0.82, 0.68), vec3(1.00, 0.96, 0.87), 1.0 - damp);
			material = mix(material, setts, laid);
		}
	}
	float diffuse = max(dot(normalize(world_normal), sun_direction), 0.0);
	vec3 lighting = mix(vec3(0.57, 0.71, 0.77), vec3(1.22, 1.17, 0.98), diffuse);
	float height_lift = clamp(world_point.y * 0.13, 0.0, 0.24);
	ALBEDO = max(material * lighting + height_lift * vec3(0.10, 0.13, 0.07), vec3(0.0));
}
