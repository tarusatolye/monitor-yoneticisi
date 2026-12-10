use tauri::image::Image;

pub fn brightness_ray_count(percent: i32) -> usize {
    // Daire dilimi mantığı: üst ışın dik, saat yönünde artar. İlk ışın ile son ışın aynı uçta olduğundan
    // %25 = 3 ışın (çeyrek), %50 = 5 ışın (yarım daire), %75 = 7 ışın (üç çeyrek). Tek ışın (yalnız üstteki) %10'da başlar; %10'un altında güneş içi boş halkadır.
    let p = percent.clamp(0, 100);
    if p < 10 {
        return 0;
    }
    ((p as usize * 8) / 100 + 1).min(8)
}

#[cfg(test)]
mod tests {
    use super::brightness_ray_count;

    #[test]
    fn rays_follow_arc() {
        assert_eq!(brightness_ray_count(0), 0);
        assert_eq!(brightness_ray_count(9), 0);
        assert_eq!(brightness_ray_count(10), 1);
        assert_eq!(brightness_ray_count(25), 3);
        assert_eq!(brightness_ray_count(50), 5);
        assert_eq!(brightness_ray_count(75), 7);
        assert_eq!(brightness_ray_count(100), 8);
        let mut prev = 0;
        for p in 0..=100 {
            let r = brightness_ray_count(p);
            assert!(r >= prev && r <= 8);
            prev = r;
        }
    }
}

/// 32x32 anti-aliased RGBA dinamik güneş tepsi ikonu üretir (2x süper örnekleme).
/// Parlaklık arttıkça merkez güneş etrafındaki ışık çizgileri 0'dan 8'e çıkar.
pub fn render_brightness_tray_icon(brightness_pct: i32, light_taskbar: bool) -> Image<'static> {
    const OUT: usize = 32;
    const SS: usize = 2;
    const SZ: usize = OUT * SS; // 64x64

    let rays = brightness_ray_count(brightness_pct);
    let (cr, cg, cb): (u8, u8, u8) = if cfg!(target_os = "macos") {
        (255, 255, 255)
    } else if light_taskbar {
        (24, 24, 24)
    } else {
        (245, 245, 245)
    };

    let mut hi = vec![0.0_f32; SZ * SZ];
    let cx = SZ as f32 * 0.5;
    let cy = SZ as f32 * 0.5;

    if rays == 0 {
        // 0%..5%: içi boş sönük güneş halkası (0 ışın)
        let r_outer = SZ as f32 * 0.24;
        let r_inner = SZ as f32 * 0.16;
        for y in 0..SZ {
            for x in 0..SZ {
                let dx = x as f32 + 0.5 - cx;
                let dy = y as f32 + 0.5 - cy;
                let d = (dx * dx + dy * dy).sqrt();
                let a_out = (r_outer + 0.8 - d).clamp(0.0, 1.0);
                let a_in = (d - (r_inner - 0.8)).clamp(0.0, 1.0);
                hi[y * SZ + x] = (a_out * a_in) * 0.82;
            }
        }
    } else {
        // Merkez dolu güneş diski
        let core_r = SZ as f32 * 0.205;
        for y in 0..SZ {
            for x in 0..SZ {
                let dx = x as f32 + 0.5 - cx;
                let dy = y as f32 + 0.5 - cy;
                let d = (dx * dx + dy * dy).sqrt();
                let a = (core_r + 0.8 - d).clamp(0.0, 1.0);
                if a > hi[y * SZ + x] {
                    hi[y * SZ + x] = a;
                }
            }
        }

        // Çevrede 0..8 güneş ışını (üstten saat yönünde artar)
        let r_start = SZ as f32 * 0.29;
        let r_end = SZ as f32 * 0.455;
        let half_thick = SZ as f32 * 0.042;
        // Işınlar üstten (dik) başlayıp saat yönünde artar: %25 = çeyrek daire (3 ışın), %50 = yarım daire (5), %75 = üç çeyrek (7), %88+ = tam daire.
        for i in 0..rays {
            let angle = -std::f32::consts::FRAC_PI_2
                + (i as f32) * (std::f32::consts::TAU / 8.0);
            let ux = angle.cos();
            let uy = angle.sin();
            let x1 = cx + ux * r_start;
            let y1 = cy + uy * r_start;
            let x2 = cx + ux * r_end;
            let y2 = cy + uy * r_end;

            let vx = x2 - x1;
            let vy = y2 - y1;
            let len_sq = vx * vx + vy * vy;

            for y in 0..SZ {
                for x in 0..SZ {
                    let px = x as f32 + 0.5 - x1;
                    let py = y as f32 + 0.5 - y1;
                    let t = ((px * vx + py * vy) / len_sq).clamp(0.0, 1.0);
                    let nx = px - t * vx;
                    let ny = py - t * vy;
                    let dist = (nx * nx + ny * ny).sqrt();
                    let a = (half_thick + 0.7 - dist).clamp(0.0, 1.0);
                    if a > hi[y * SZ + x] {
                        hi[y * SZ + x] = a;
                    }
                }
            }
        }
    }

    // 2x2 downsample -> 32x32 RGBA
    let mut rgba = vec![0_u8; OUT * OUT * 4];
    for y in 0..OUT {
        for x in 0..OUT {
            let mut sum = 0.0_f32;
            for sy in 0..SS {
                for sx in 0..SS {
                    sum += hi[(y * SS + sy) * SZ + (x * SS + sx)];
                }
            }
            let alpha = ((sum / (SS * SS) as f32) * 255.0).round().clamp(0.0, 255.0) as u8;
            let idx = (y * OUT + x) * 4;
            rgba[idx] = cr;
            rgba[idx + 1] = cg;
            rgba[idx + 2] = cb;
            rgba[idx + 3] = alpha;
        }
    }

    Image::new_owned(rgba, OUT as u32, OUT as u32)
}
