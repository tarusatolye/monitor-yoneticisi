//! macOS arka ucu: Apple Silicon DDC/CI (IOAVService), DisplayServices (dahili ekran),
//! CoreGraphics gamma tablosu. Parla'nın Swift sürümündeki DDC.swift/Displays.swift/Gamma.swift mantığının Rust karşılığı.

use core_foundation_sys::base::{CFAllocatorRef, CFRelease, CFTypeRef, kCFAllocatorDefault};
use core_foundation_sys::dictionary::{CFDictionaryGetValue, CFDictionaryRef};
use core_foundation_sys::string::{
    kCFStringEncodingUTF8, CFStringCreateWithCString, CFStringGetCString, CFStringRef,
};
use std::ffi::{c_char, c_void, CStr, CString};
use std::sync::{Arc, Mutex};
use std::thread::sleep;
use std::time::Duration;

pub const MIN_SOFT_SCALE: f64 = 0.05;

type IoService = u32;
type IoReturn = i32;
const K_IO_RETURN_SUCCESS: IoReturn = 0;

#[link(name = "IOKit", kind = "framework")]
extern "C" {
    fn IOServiceMatching(name: *const c_char) -> *mut c_void;
    fn IOServiceGetMatchingServices(main_port: u32, matching: *mut c_void, iter: *mut u32) -> i32;
    fn IOIteratorNext(iter: u32) -> IoService;
    fn IOObjectRelease(obj: u32) -> i32;
    fn IORegistryEntryCreateCFProperty(
        entry: IoService,
        key: CFStringRef,
        alloc: CFAllocatorRef,
        options: u32,
    ) -> CFTypeRef;
    // Özel semboller (MonitorControl / m1ddc ile aynı)
    fn IOAVServiceCreateWithService(alloc: CFAllocatorRef, service: IoService) -> CFTypeRef;
    fn IOAVServiceReadI2C(svc: CFTypeRef, chip: u32, offset: u32, out: *mut c_void, size: u32) -> IoReturn;
    fn IOAVServiceWriteI2C(svc: CFTypeRef, chip: u32, offset: u32, input: *const c_void, size: u32) -> IoReturn;
}

#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGGetOnlineDisplayList(max: u32, ids: *mut u32, count: *mut u32) -> i32;
    fn CGDisplayIsBuiltin(id: u32) -> u32;
    fn CGDisplayVendorNumber(id: u32) -> u32;
    fn CGDisplayModelNumber(id: u32) -> u32;
    fn CGDisplaySerialNumber(id: u32) -> u32;
    fn CGSetDisplayTransferByTable(id: u32, n: u32, r: *const f32, g: *const f32, b: *const f32) -> i32;
    fn CGDisplayRestoreColorSyncSettings();
}

fn cfstr(s: &str) -> CFStringRef {
    let c = CString::new(s).unwrap();
    unsafe { CFStringCreateWithCString(kCFAllocatorDefault, c.as_ptr(), kCFStringEncodingUTF8) }
}

fn cfstring_to_string(s: CFStringRef) -> Option<String> {
    if s.is_null() {
        return None;
    }
    let mut buf = [0 as c_char; 256];
    let ok = unsafe { CFStringGetCString(s, buf.as_mut_ptr(), buf.len() as _, kCFStringEncodingUTF8) };
    if ok == 0 {
        return None;
    }
    Some(unsafe { CStr::from_ptr(buf.as_ptr()) }.to_string_lossy().into_owned())
}

// ---------------------------------------------------------------- DDC/CI

pub struct Ddc {
    service: usize, // CFTypeRef (IOAVServiceRef)
    lock: Mutex<()>,
}
impl Drop for Ddc {
    fn drop(&mut self) {
        if self.service != 0 {
            unsafe { CFRelease(self.service as CFTypeRef) };
        }
    }
}

fn checksum(bytes: &[u8]) -> u8 {
    bytes.iter().fold(0x6E ^ 0x51, |a, b| a ^ b)
}
fn usleep(us: u64) {
    sleep(Duration::from_micros(us));
}

impl Ddc {
    fn set(&self, vcp: u8, value: i32) -> bool {
        let _g = self.lock.lock().unwrap();
        let v = value.clamp(0, 0xFFFF) as u16;
        let mut packet = vec![0x84u8, 0x03, vcp, (v >> 8) as u8, (v & 0xFF) as u8];
        packet.push(checksum(&packet));
        for _ in 0..3 {
            let r = unsafe {
                IOAVServiceWriteI2C(self.service as CFTypeRef, 0x37, 0x51, packet.as_ptr() as *const c_void, packet.len() as u32)
            };
            usleep(10_000);
            if r == K_IO_RETURN_SUCCESS {
                return true;
            }
            usleep(20_000);
        }
        false
    }

    /// DDC/CI yetenek dizgesi (komut 0xF3), parça parça okunur. Salt okunur.
    fn capabilities(&self) -> Option<String> {
        let _g = self.lock.lock().unwrap();
        let mut out: Vec<u8> = vec![];
        let mut offset: u16 = 0;
        for _ in 0..96 {
            let mut request = vec![0x83u8, 0xF3, (offset >> 8) as u8, (offset & 0xFF) as u8];
            request.push(checksum(&request));
            let mut chunk: Option<Vec<u8>> = None;
            for _ in 0..3 {
                let mut reply = [0u8; 40];
                let w = unsafe {
                    IOAVServiceWriteI2C(self.service as CFTypeRef, 0x37, 0x51, request.as_ptr() as *const c_void, request.len() as u32)
                };
                usleep(50_000);
                let r = unsafe {
                    IOAVServiceReadI2C(self.service as CFTypeRef, 0x37, 0x51, reply.as_mut_ptr() as *mut c_void, reply.len() as u32)
                };
                let len = (reply[1] & 0x7F) as usize;
                if w == K_IO_RETURN_SUCCESS
                    && r == K_IO_RETURN_SUCCESS
                    && reply[2] == 0xE3
                    && len >= 3
                    && len <= 35
                    && ((reply[3] as u16) << 8 | reply[4] as u16) == offset
                {
                    chunk = Some(reply[5..5 + (len - 3)].to_vec());
                    break;
                }
                usleep(30_000);
            }
            let chunk = chunk?;
            if chunk.is_empty() {
                break;
            }
            offset += chunk.len() as u16;
            out.extend_from_slice(&chunk);
        }
        if out.is_empty() { None } else { Some(String::from_utf8_lossy(&out).to_string()) }
    }

    fn get(&self, vcp: u8) -> Option<(i32, i32)> {
        let _g = self.lock.lock().unwrap();
        let mut request = vec![0x82u8, 0x01, vcp];
        request.push(checksum(&request));
        for _ in 0..3 {
            let mut reply = [0u8; 12];
            let w = unsafe {
                IOAVServiceWriteI2C(self.service as CFTypeRef, 0x37, 0x51, request.as_ptr() as *const c_void, request.len() as u32)
            };
            usleep(50_000);
            let r = unsafe {
                IOAVServiceReadI2C(self.service as CFTypeRef, 0x37, 0x51, reply.as_mut_ptr() as *mut c_void, reply.len() as u32)
            };
            if w == K_IO_RETURN_SUCCESS && r == K_IO_RETURN_SUCCESS && reply[2] == 0x02 && reply[3] == 0x00 {
                let max = (reply[6] as i32) << 8 | reply[7] as i32;
                let cur = (reply[8] as i32) << 8 | reply[9] as i32;
                return Some((cur, max));
            }
            usleep(30_000);
        }
        None
    }
}

/// Her harici ekran konektörü için DDC kanalı (kayıt defteri sırasıyla).
fn external_channels() -> Vec<Arc<Ddc>> {
    let mut out = vec![];
    unsafe {
        let matching = IOServiceMatching(b"DCPAVServiceProxy\0".as_ptr() as *const c_char);
        if matching.is_null() {
            return out;
        }
        let mut iter: u32 = 0;
        if IOServiceGetMatchingServices(0, matching, &mut iter) != 0 {
            return out;
        }
        let key = cfstr("Location");
        loop {
            let entry = IOIteratorNext(iter);
            if entry == 0 {
                break;
            }
            let loc = IORegistryEntryCreateCFProperty(entry, key, kCFAllocatorDefault, 0);
            let is_external = !loc.is_null() && cfstring_to_string(loc as CFStringRef).as_deref() == Some("External");
            if !loc.is_null() {
                CFRelease(loc);
            }
            if is_external {
                let svc = IOAVServiceCreateWithService(kCFAllocatorDefault, entry);
                if !svc.is_null() {
                    out.push(Arc::new(Ddc { service: svc as usize, lock: Mutex::new(()) }));
                }
            }
            IOObjectRelease(entry);
        }
        CFRelease(key as CFTypeRef);
        IOObjectRelease(iter);
    }
    out
}

// ---------------------------------------------------------------- DisplayServices (dahili)

type DsGet = unsafe extern "C" fn(u32, *mut f32) -> i32;
type DsSet = unsafe extern "C" fn(u32, f32) -> i32;

fn symbol(lib: &str, name: &str) -> Option<*mut c_void> {
    let l = CString::new(lib).ok()?;
    let n = CString::new(name).ok()?;
    unsafe {
        let h = libc::dlopen(l.as_ptr(), libc::RTLD_LAZY);
        if h.is_null() {
            return None;
        }
        let p = libc::dlsym(h, n.as_ptr());
        if p.is_null() { None } else { Some(p) }
    }
}
const DS_PATH: &str = "/System/Library/PrivateFrameworks/DisplayServices.framework/DisplayServices";

fn ds_get(id: u32) -> Option<i32> {
    let f: DsGet = unsafe { std::mem::transmute(symbol(DS_PATH, "DisplayServicesGetBrightness")?) };
    let mut v: f32 = 0.0;
    if unsafe { f(id, &mut v) } == 0 { Some((v * 100.0).round() as i32) } else { None }
}
fn ds_set(id: u32, pct: i32) -> bool {
    match symbol(DS_PATH, "DisplayServicesSetBrightness") {
        Some(p) => {
            let f: DsSet = unsafe { std::mem::transmute(p) };
            unsafe { f(id, pct.clamp(0, 100) as f32 / 100.0) == 0 }
        }
        None => false,
    }
}

/// Ekran adı: CoreDisplay özel API'si (NSScreen.localizedName ile aynı kaynak).
fn display_name(id: u32) -> Option<String> {
    type InfoFn = unsafe extern "C" fn(u32) -> CFDictionaryRef;
    let f: InfoFn = unsafe {
        std::mem::transmute(symbol("/System/Library/Frameworks/CoreDisplay.framework/CoreDisplay", "CoreDisplay_DisplayCreateInfoDictionary")?)
    };
    unsafe {
        let dict = f(id);
        if dict.is_null() {
            return None;
        }
        let key = cfstr("DisplayProductName");
        let names = CFDictionaryGetValue(dict, key as *const c_void) as CFDictionaryRef;
        let mut result = None;
        if !names.is_null() {
            let en = cfstr("en_US");
            let mut v = CFDictionaryGetValue(names, en as *const c_void);
            CFRelease(en as CFTypeRef);
            if v.is_null() {
                // ilk dili al
                let count = core_foundation_sys::dictionary::CFDictionaryGetCount(names) as usize;
                if count > 0 {
                    let mut keys = vec![std::ptr::null::<c_void>(); count];
                    let mut vals = vec![std::ptr::null::<c_void>(); count];
                    core_foundation_sys::dictionary::CFDictionaryGetKeysAndValues(names, keys.as_mut_ptr(), vals.as_mut_ptr());
                    v = vals[0];
                }
            }
            if !v.is_null() {
                result = cfstring_to_string(v as CFStringRef);
            }
        }
        CFRelease(key as CFTypeRef);
        CFRelease(dict as CFTypeRef);
        result
    }
}

// ---------------------------------------------------------------- Ortak arayüz

#[derive(Clone)]
pub struct Native {
    pub cg_id: u32,
    pub ddc: Option<Arc<Ddc>>,
}

pub struct RawDisplay {
    pub id: String,
    pub name: String,
    pub builtin: bool,
    pub native: Native,
    pub hw: super::display::Mode,
}

fn online_ids() -> Vec<u32> {
    let mut count: u32 = 0;
    unsafe { CGGetOnlineDisplayList(0, std::ptr::null_mut(), &mut count) };
    let mut ids = vec![0u32; count as usize];
    unsafe { CGGetOnlineDisplayList(count, ids.as_mut_ptr(), &mut count) };
    ids.truncate(count as usize);
    ids
}

fn key_of(id: u32) -> String {
    unsafe { format!("{}-{}-{}", CGDisplayVendorNumber(id), CGDisplayModelNumber(id), CGDisplaySerialNumber(id)) }
}

pub fn enumerate() -> Vec<RawDisplay> {
    use super::display::Mode;
    let externals = external_channels();
    let mut ext_index = 0;
    let mut list = vec![];
    for cg in online_ids() {
        let builtin = unsafe { CGDisplayIsBuiltin(cg) } != 0;
        let mut ddc = None;
        let mut hw = Mode::Software;
        if builtin {
            if ds_get(cg).is_some() {
                hw = Mode::Builtin;
            }
        } else if ext_index < externals.len() {
            ddc = Some(externals[ext_index].clone());
            ext_index += 1;
            hw = Mode::Ddc;
        }
        list.push(RawDisplay {
            id: key_of(cg),
            name: display_name(cg).unwrap_or_default(),
            builtin,
            native: Native { cg_id: cg, ddc },
            hw,
        });
    }
    list
}

pub fn signature() -> String {
    let mut v: Vec<String> = online_ids().iter().map(|i| key_of(*i)).collect();
    v.sort();
    v.join("|")
}

pub fn ddc_get(n: &Native, vcp: u8) -> Option<(i32, i32)> {
    n.ddc.as_ref()?.get(vcp)
}
pub fn ddc_capabilities(n: &Native) -> Option<String> {
    n.ddc.as_ref()?.capabilities()
}
pub fn ddc_set(n: &Native, vcp: u8, value: i32) -> bool {
    n.ddc.as_ref().map(|d| d.set(vcp, value)).unwrap_or(false)
}
pub fn builtin_get(n: &Native) -> Option<i32> {
    ds_get(n.cg_id)
}
pub fn builtin_set(n: &Native, pct: i32) -> bool {
    ds_set(n.cg_id, pct)
}

pub fn apply_gamma(n: &Native, r: f64, g: f64, b: f64) {
    let rt = crate::color::ramp(r);
    let gt = crate::color::ramp(g);
    let bt = crate::color::ramp(b);
    unsafe { CGSetDisplayTransferByTable(n.cg_id, 256, rt.as_ptr(), gt.as_ptr(), bt.as_ptr()) };
}
pub fn clear_stale_dim(_: &Native) {}
pub fn restore_gamma() {
    unsafe { CGDisplayRestoreColorSyncSettings() };
}

/// Öndeki uygulamanın bundle kimliği.
pub fn foreground_app() -> Option<String> {
    use std::process::Command;
    let front = Command::new("/usr/bin/lsappinfo").arg("front").output().ok()?;
    let asn = String::from_utf8_lossy(&front.stdout).trim().to_string();
    if asn.is_empty() {
        return None;
    }
    let info = Command::new("/usr/bin/lsappinfo").args(["info", "-only", "bundleid", &asn]).output().ok()?;
    let text = String::from_utf8_lossy(&info.stdout);
    // "bundleid"="org.videolan.vlc"
    let v = text.split('=').nth(1)?.trim().trim_matches('"').to_string();
    if v.is_empty() || v == "[ NULL ]" { None } else { Some(v) }
}

/// Yerel saat: ("HH:MM", "YYYY-MM-DD")
pub fn local_time() -> (String, String) {
    unsafe {
        let t = libc::time(std::ptr::null_mut());
        let mut tm: libc::tm = std::mem::zeroed();
        libc::localtime_r(&t, &mut tm);
        (
            format!("{:02}:{:02}", tm.tm_hour, tm.tm_min),
            format!("{:04}-{:02}-{:02}", tm.tm_year + 1900, tm.tm_mon + 1, tm.tm_mday),
        )
    }
}

/// Girişte başlat: kullanıcı LaunchAgent'ı.
pub fn set_login_item(enabled: bool) {
    let Some(home) = std::env::var_os("HOME") else { return };
    let dir = std::path::Path::new(&home).join("Library/LaunchAgents");
    let plist = dir.join("tr.tarus.monitor-yoneticisi.plist");
    if enabled {
        if let Ok(exe) = std::env::current_exe() {
            let _ = std::fs::create_dir_all(&dir);
            let body = format!(
                "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">\n<plist version=\"1.0\"><dict>\n<key>Label</key><string>tr.tarus.monitor-yoneticisi</string>\n<key>ProgramArguments</key><array><string>{}</string></array>\n<key>RunAtLoad</key><true/>\n</dict></plist>\n",
                exe.to_string_lossy()
            );
            let _ = std::fs::write(&plist, body);
        }
    } else {
        let _ = std::fs::remove_file(&plist);
    }
}

pub fn attach_console() {}
