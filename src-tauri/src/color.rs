//! Renk sıcaklığı (Kelvin → RGB çarpanları). Tanner Helland yaklaşımı, 6500 K ≈ (1,1,1).

pub const TEMP_MIN: i32 = 2700;
pub const TEMP_MAX: i32 = 9300;

fn raw(k: f64) -> (f64, f64, f64) {
    let t = k / 100.0;
    let r = if t <= 66.0 { 255.0 } else { 329.698727446 * (t - 60.0).powf(-0.1332047592) };
    let g = if t <= 66.0 {
        99.4708025861 * t.ln() - 161.1195681661
    } else {
        288.1221695283 * (t - 60.0).powf(-0.0755148492)
    };
    let b = if t >= 66.0 {
        255.0
    } else if t <= 19.0 {
        0.0
    } else {
        138.5177312231 * (t - 10.0).ln() - 305.0447927307
    };
    let c = |x: f64| x.clamp(0.0, 255.0) / 255.0;
    (c(r), c(g), c(b))
}

pub fn kelvin_to_rgb(kelvin: f64) -> (f64, f64, f64) {
    let base = raw(6500.0);
    let cur = raw(kelvin);
    (
        (cur.0 / base.0).min(1.0),
        (cur.1 / base.1).min(1.0),
        (cur.2 / base.2).min(1.0),
    )
}

/// 256 girişli gamma tablosu (0..1).
pub fn ramp(scale: f64) -> Vec<f32> {
    (0..256).map(|i| (i as f64 / 255.0 * scale) as f32).collect()
}
