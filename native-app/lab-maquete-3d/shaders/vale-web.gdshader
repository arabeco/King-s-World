shader_type spatial;
render_mode unshaded, cull_disabled;

uniform sampler2D surface_texture : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform vec4 tint : source_color = vec4(1.0);
uniform bool use_texture = false;
uniform bool use_vertex_color = false;
uniform bool ground_mapping = false;
uniform vec2 texture_scale = vec2(1.0);
varying vec3 world_normal;
varying vec2 world_xz;

void vertex() {
	world_normal = normalize(MODEL_NORMAL_MATRIX * NORMAL);
	world_xz = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec2 coords = (ground_mapping ? world_xz : UV) * texture_scale;
	vec3 albedo = use_texture ? texture(surface_texture, coords).rgb : vec3(1.0);
	float light = max(0.0, dot(normalize(world_normal), normalize(vec3(0.35, 0.76, 0.46))));
	vec3 illumination = mix(vec3(0.82, 0.85, 0.85), vec3(1.27, 1.13, 0.97), light);
	ALBEDO = tint.rgb * albedo * (use_vertex_color ? COLOR.rgb : vec3(1.0)) * illumination;
}
