shader_type spatial;
render_mode cull_disabled, specular_schlick_ggx;

uniform sampler2D cobbles : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D cobbles_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D earth : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float stone_scale = 0.62;
varying vec2 ground_position;

void vertex() {
	ground_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec2 stone_uv = ground_position * stone_scale;
	vec3 stone = texture(cobbles, stone_uv).rgb;
	float grain = texture(earth, ground_position * 1.22).r;
	float broken_edge = COLOR.a + (grain - 0.75) * 0.35;
	float stone_cover = smoothstep(0.04, 0.78, broken_edge);
	vec3 rim = mix(vec3(0.33, 0.28, 0.20), vec3(0.38, 0.42, 0.26), smoothstep(0.61, 0.94, grain));
	vec3 weathered_stone = stone * mix(vec3(0.81, 0.89, 0.73), vec3(1.12, 1.06, 1.04), smoothstep(0.45, 0.89, grain));
	ALBEDO = mix(rim * (0.72 + grain * 0.37), weathered_stone, stone_cover) * COLOR.rgb;
	NORMAL_MAP = texture(cobbles_normal, stone_uv).rgb;
	NORMAL_MAP_DEPTH = stone_cover * 0.67;
	ROUGHNESS = mix(1.0, 0.83, stone_cover);
	SPECULAR = 0.21;
}
