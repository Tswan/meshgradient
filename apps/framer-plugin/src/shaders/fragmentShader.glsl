precision mediump float;

uniform vec2 u_resolution;
uniform vec4 u_baseColor; // Background color with alpha
uniform float u_noise;
uniform vec4 u_colors[NUM_COLORS];
uniform vec2 u_positions[NUM_COLORS];
uniform float u_radius[NUM_COLORS];

vec3 mod289(vec3 x) {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}
float mod289(float x) {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}
float permute(float x) {
    return mod289(((x * 34.0) + 10.0) * x);
}
vec2 rgrad2(vec2 p, float rot) {
    float u = permute(permute(p.x) + p.y) * 0.0243902439 + rot;
    u = fract(u) * 6.28318530718; // 2*pi
    return vec2(cos(u), sin(u));
}
vec3 psrdnoise(vec2 pos, vec2 per, float rot) {
    pos.y += 0.01;
    vec2 uv = vec2(pos.x + pos.y * 0.5, pos.y);
    vec2 i0 = floor(uv);
    vec2 f0 = fract(uv);
    vec2 i1 = (f0.x > f0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec2 p0 = vec2(i0.x - i0.y * 0.5, i0.y);
    vec2 p1 = vec2(p0.x + i1.x - i1.y * 0.5, p0.y + i1.y);
    vec2 p2 = vec2(p0.x + 0.5, p0.y + 1.0);
    vec2 d0 = pos - p0;
    vec2 d1 = pos - p1;
    vec2 d2 = pos - p2;
    vec3 xw = mod(vec3(p0.x, p1.x, p2.x), per.x);
    vec3 yw = mod(vec3(p0.y, p1.y, p2.y), per.y);
    vec3 iuw = xw + 0.5 * yw;
    vec3 ivw = yw;
    vec2 g0 = rgrad2(vec2(iuw.x, ivw.x), rot);
    vec2 g1 = rgrad2(vec2(iuw.y, ivw.y), rot);
    vec2 g2 = rgrad2(vec2(iuw.z, ivw.z), rot);
    vec3 w = vec3(dot(g0, d0), dot(g1, d1), dot(g2, d2));
    vec3 t = 0.8 - vec3(dot(d0, d0), dot(d1, d1), dot(d2, d2));
    t = max(t, 0.0);
    vec3 t4 = t * t * t * t;
    return 11.0 * vec3(dot(t4, w));
}

vec4 blendAverage(vec4 base, vec4 blend) {
    return (base + blend) / 2.0;
}

// Elliptical distance calculation
float ellipticalDistance(vec2 uv, vec2 center, vec2 radii, float angle) {
    vec2 toUV = uv - center;

    // Rotate UV coordinates by the angle
    float cosA = cos(angle);
    float sinA = sin(angle);
    vec2 rotated = vec2(
        cosA * toUV.x + sinA * toUV.y,
        -sinA * toUV.x + cosA * toUV.y
    );

    // Scale coordinates to create an ellipse
    vec2 scaled = rotated / radii;

    // Return the distance in elliptical space
    return length(scaled);
}


void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    vec4 color = u_baseColor;
    float noiseIntensity = u_noise;
    vec2 canvasCenter = vec2(0.5, 0.5);

    for (int i = 0; i < NUM_COLORS; i++) {
        vec2 position = u_positions[i];
        vec4 gradientColor = u_colors[i];
        float radius = u_radius[i];

        // Calculate the angle pointing towards the center
        vec2 toCenter = canvasCenter - position;
        toCenter.y = -toCenter.y;
        float angle = atan(toCenter.x, toCenter.y);

        // Gaussian weights for blending with elliptical distortion
        for (float dx = -2.0; dx <= 2.0; dx++) {
            for (float dy = -2.0; dy <= 2.0; dy++) {
                float noise = psrdnoise(uv * noiseIntensity, vec2(10.0, 10.0), 0.0).x;
                vec2 samplePos = position + vec2(dx, dy) * 0.005 + vec2(noise) * 0.01;

                // vec2 radii = vec2(
                //     mix(0.6, 1.0, 1.0 - (abs(toCenter.y) * 0.8) - (abs(toCenter.x) * 0.8)), // X-axis elongation
                //     mix(1.5, 1.0, 1.0 - (abs(toCenter.y) * 0.5) - (abs(toCenter.x) * 0.5))
                // );

                vec2 radii = vec2(
                    radius, radius
                );

                float eDist = ellipticalDistance(uv, samplePos, radii, angle);
                float dist;
                if (eDist > 0.0) {
                    dist = eDist;
                } else {
                    dist = distance(uv, position);
                }

                // float dist = distance(uv, position);
                float weight = 1.0 - smoothstep(0.001, 0.5, dist);
                color = mix(color, blendAverage(color, gradientColor), weight * 0.1);
            }
        }
    }


    gl_FragColor = color;
}