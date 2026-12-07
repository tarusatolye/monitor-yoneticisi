//! Windows: görev çubuğu tepsi simgesinin üzerinde fare tekerleği ile parlaklığı 5'er 5'er değiştirir.

use std::sync::mpsc::{channel, Sender};
use std::sync::{Mutex, OnceLock};
use tauri::{AppHandle, Manager};
use windows::Win32::Foundation::{LPARAM, LRESULT, WPARAM};
use windows::Win32::UI::WindowsAndMessaging::{
    CallNextHookEx, GetMessageW, SetWindowsHookExW, MSG, MSLLHOOKSTRUCT, WH_MOUSE_LL,
    WM_MOUSEWHEEL,
};

pub const ADIM: i32 = 5;

static APP: OnceLock<AppHandle> = OnceLock::new();
static GONDER: OnceLock<Mutex<Sender<i32>>> = OnceLock::new();

unsafe extern "system" fn kanca(kod: i32, w: WPARAM, l: LPARAM) -> LRESULT {
    if kod >= 0 && w.0 as u32 == WM_MOUSEWHEEL {
        let bilgi = &*(l.0 as *const MSLLHOOKSTRUCT);
        let delta = (bilgi.mouseData >> 16) as i16 as i32;
        if delta != 0 {
            if let Some(Ok(Some(r))) = APP.get().and_then(|a| a.tray_by_id("main")).map(|t| t.rect()) {
                let (px, py) = (bilgi.pt.x as f64, bilgi.pt.y as f64);
                let pos = r.position.to_physical::<f64>(1.0);
                let boy = r.size.to_physical::<f64>(1.0);
                if px >= pos.x && px < pos.x + boy.width && py >= pos.y && py < pos.y + boy.height {
                    if let Some(g) = GONDER.get() {
                        if let Ok(g) = g.lock() {
                            let _ = g.send(if delta > 0 { ADIM } else { -ADIM });
                        }
                    }
                    return LRESULT(1);
                }
            }
        }
    }
    CallNextHookEx(None, kod, w, l)
}

pub fn baslat(app: AppHandle) {
    if APP.set(app.clone()).is_err() {
        return;
    }
    let (tx, rx) = channel::<i32>();
    let _ = GONDER.set(Mutex::new(tx));

    std::thread::spawn(move || {
        while let Ok(mut toplam) = rx.recv() {
            while let Ok(d) = rx.try_recv() {
                toplam += d;
            }
            crate::tray_step_brightness(&app, toplam);
        }
    });

    std::thread::spawn(|| unsafe {
        if SetWindowsHookExW(WH_MOUSE_LL, Some(kanca), None, 0).is_err() {
            return;
        }
        let mut msg = MSG::default();
        while GetMessageW(&mut msg, None, 0, 0).as_bool() {}
    });
}
