//! macOS: menü çubuğundaki tepsi simgesinin üzerinde kaydırma ile parlaklığı 5'er 5'er değiştirir.

use block2::RcBlock;
use objc2_app_kit::{NSEvent, NSEventMask};
use std::ptr::NonNull;
use std::sync::mpsc::{channel, Sender};
use std::sync::{Mutex, OnceLock};
use tauri::{AppHandle, Position};

pub const ADIM: i32 = 5;
const PANEL_ESIK: f64 = 12.0;
const OLAY_AZAMI: f64 = 120.0;

#[repr(C)]
struct CGRect {
    x: f64,
    y: f64,
    w: f64,
    h: f64,
}
#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGMainDisplayID() -> u32;
    fn CGDisplayBounds(id: u32) -> CGRect;
}

static GONDER: OnceLock<Mutex<Sender<i32>>> = OnceLock::new();
static BIRIKIM: Mutex<f64> = Mutex::new(0.0);

fn simge_uzerinde(app: &AppHandle) -> bool {
    let Some(tray) = app.tray_by_id("main") else { return false };
    let Ok(Some(r)) = tray.rect() else { return false };
    let scale = app.primary_monitor().ok().flatten().map(|m| m.scale_factor()).unwrap_or(1.0);
    let (px, py) = match r.position {
        Position::Physical(p) => (p.x as f64 / scale, p.y as f64 / scale),
        Position::Logical(p) => (p.x, p.y),
    };
    let (w, h) = match r.size {
        tauri::Size::Physical(s) => (s.width as f64 / scale, s.height as f64 / scale),
        tauri::Size::Logical(s) => (s.width, s.height),
    };
    let loc = NSEvent::mouseLocation();
    let ust = unsafe { CGDisplayBounds(CGMainDisplayID()) }.h;
    let (mx, my) = (loc.x, ust - loc.y);
    mx >= px && mx < px + w && my >= py && my < py + h
}

fn isle(app: &AppHandle, e: &NSEvent) -> bool {
    if !simge_uzerinde(app) {
        *BIRIKIM.lock().unwrap() = 0.0;
        return false;
    }
    if !e.momentumPhase().is_empty() {
        return true;
    }
    let precise = e.hasPreciseScrollingDeltas();
    let mut dy = if precise { e.scrollingDeltaY() } else { e.deltaY() };
    if e.isDirectionInvertedFromDevice() {
        dy = -dy;
    }
    dy = dy.clamp(-OLAY_AZAMI, OLAY_AZAMI);
    let esik = if precise { PANEL_ESIK } else { 1.0 };
    let adim = {
        let mut b = BIRIKIM.lock().unwrap();
        *b += dy;
        let n = (*b / esik).trunc();
        *b -= n * esik;
        n as i32
    };
    if adim != 0 {
        if let Some(g) = GONDER.get() {
            if let Ok(g) = g.lock() {
                let _ = g.send(adim * ADIM);
            }
        }
    }
    true
}

pub fn baslat(app: AppHandle) {
    let (tx, rx) = channel::<i32>();
    let _ = GONDER.set(Mutex::new(tx));

    let a_worker = app.clone();
    std::thread::spawn(move || {
        while let Ok(mut toplam) = rx.recv() {
            while let Ok(d) = rx.try_recv() {
                toplam += d;
            }
            crate::tray_step_brightness(&a_worker, toplam);
        }
    });

    let a1 = app.clone();
    let genel = RcBlock::new(move |e: NonNull<NSEvent>| {
        isle(&a1, unsafe { e.as_ref() });
    });
    let a2 = app;
    let yerel = RcBlock::new(move |e: NonNull<NSEvent>| -> *mut NSEvent {
        if isle(&a2, unsafe { e.as_ref() }) { std::ptr::null_mut() } else { e.as_ptr() }
    });
    unsafe {
        let g = NSEvent::addGlobalMonitorForEventsMatchingMask_handler(NSEventMask::ScrollWheel, &genel);
        let y = NSEvent::addLocalMonitorForEventsMatchingMask_handler(NSEventMask::ScrollWheel, &yerel);
        std::mem::forget(g);
        std::mem::forget(y);
    }
    std::mem::forget(genel);
    std::mem::forget(yerel);
}
