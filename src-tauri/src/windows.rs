//! Windows arka ucu: DDC/CI (dxva2), WMI (dahili ekran, PowerShell/CIM), gamma ramp, kayıt defteri.
//! Parla'nın C# sürümündeki (DisplayController.cs / NativeMethods.cs) mantığın Rust karşılığı.

use std::ffi::c_void;
use std::os::windows::process::CommandExt;
use std::process::Command;
use std::sync::{Arc, Mutex};
use windows::core::{PCWSTR, PWSTR};
use windows::Win32::Devices::Display::{
    DestroyPhysicalMonitor, GetMonitorBrightness, GetNumberOfPhysicalMonitorsFromHMONITOR,
    CapabilitiesRequestAndCapabilitiesReply, GetCapabilitiesStringLength, GetPhysicalMonitorsFromHMONITOR, GetVCPFeatureAndVCPFeatureReply, SetMonitorBrightness, SetVCPFeature,
    PHYSICAL_MONITOR,
};
use windows::Win32::Foundation::{BOOL, CloseHandle, HANDLE, LPARAM, RECT};
use windows::Win32::Graphics::Gdi::{
    CreateDCW, DeleteDC, EnumDisplayDevicesW, EnumDisplayMonitors, GetMonitorInfoW, DISPLAY_DEVICEW, HDC, HMONITOR,
    MONITORINFO, MONITORINFOEXW,
};
use windows::Win32::System::Console::{AttachConsole, ATTACH_PARENT_PROCESS};
use windows::Win32::System::Registry::{
    RegCloseKey, RegDeleteValueW, RegEnumKeyExW, RegGetValueW, RegOpenKeyExW, RegQueryValueExW, RegSetValueExW, HKEY,
    HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE, KEY_READ, KEY_SET_VALUE, REG_SZ, RRF_RT_REG_DWORD,
};
use windows::Win32::System::SystemInformation::GetLocalTime;
use windows::Win32::System::Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION};
use windows::Win32::UI::ColorSystem::{GetDeviceGammaRamp, SetDeviceGammaRamp};
use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowThreadProcessId};

/// Windows gamma ramp'i çok koyu tabloları reddeder; yazılımsal karartma alt sınırı.
pub const MIN_SOFT_SCALE: f64 = 0.5;
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}
fn from_wide(buf: &[u16]) -> String {
    let n = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
    String::from_utf16_lossy(&buf[..n])
}

#[derive(Clone)]
pub struct Native {
    /// \\.\DISPLAY1 gibi GDI aygıt adı
    pub device: String,
    /// dxva2 fiziksel monitör tutamacı (0 = yok); programın ömrü boyunca açık kalır
    pub physical: Arc<Mutex<isize>>,
    pub internal_wmi: bool,
}

pub struct RawDisplay {
    pub id: String,
    pub name: String,
    pub builtin: bool,
    pub native: Native,
    pub hw: super::display::Mode,
}

// ---------------------------------------------------------------- WMI (PowerShell/CIM)

fn powershell(script: &str) -> Option<String> {
    let out = Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    Some(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

fn wmi_get() -> Option<i32> {
    powershell("(Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightness -ErrorAction Stop | Where-Object { $_.Active } | Select-Object -First 1).CurrentBrightness")?
        .parse::<i32>()
        .ok()
}
fn wmi_set(pct: i32) -> bool {
    let p = pct.clamp(0, 100);
    powershell(&format!(
        "Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightnessMethods -ErrorAction Stop | Where-Object {{ $_.Active }} | Select-Object -First 1 | Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{{Timeout=[uint32]1;Brightness=[byte]{}}} | Out-Null",
        p
    ))
    .is_some()
}

// ---------------------------------------------------------------- Kayıt defteri / EDID

fn reg_read(key: HKEY, name: &str) -> Option<Vec<u8>> {
    let n = wide(name);
    let mut size: u32 = 0;
    unsafe {
        if RegQueryValueExW(key, PCWSTR(n.as_ptr()), None, None, None, Some(&mut size)).is_err() || size == 0 {
            return None;
        }
        let mut buf = vec![0u8; size as usize];
        if RegQueryValueExW(key, PCWSTR(n.as_ptr()), None, None, Some(buf.as_mut_ptr()), Some(&mut size)).is_err() {
            return None;
        }
        buf.truncate(size as usize);
        Some(buf)
    }
}

fn open_key(root: HKEY, path: &str) -> Option<HKEY> {
    let p = wide(path);
    let mut h = HKEY::default();
    unsafe {
        if RegOpenKeyExW(root, PCWSTR(p.as_ptr()), 0, KEY_READ, &mut h).is_ok() { Some(h) } else { None }
    }
}

fn parse_edid_name(edid: &[u8]) -> Option<String> {
    if edid.len() < 128 {
        return None;
    }
    for off in [54usize, 72, 90, 108] {
        let d = &edid[off..off + 18];
        if d[0] == 0 && d[1] == 0 && d[3] == 0xFC {
            let name: String = d[5..18].iter().take_while(|&&c| c != 0x0A && c != 0).map(|&c| c as char).collect();
            let name = name.trim().to_string();
            if !name.is_empty() {
                return Some(name);
            }
        }
    }
    None
}

/// MONITOR\GSM5B6E\{guid}\0001 → EDID'deki model adı (ör. "GS27F").
fn edid_name(device_id: &str) -> Option<String> {
    let mut parts = device_id.split('\\');
    let _ = parts.next()?; // MONITOR
    let hwid = parts.next()?;
    let driver_tail: String = parts.collect::<Vec<_>>().join("\\");
    let base = format!("SYSTEM\\CurrentControlSet\\Enum\\DISPLAY\\{}", hwid);
    let root = open_key(HKEY_LOCAL_MACHINE, &base)?;
    let mut found: Vec<String> = vec![];
    let mut i = 0u32;
    loop {
        let mut buf = [0u16; 256];
        let mut len = buf.len() as u32;
        let r = unsafe { RegEnumKeyExW(root, i, PWSTR(buf.as_mut_ptr()), &mut len, None, PWSTR::null(), None, None) };
        if r.is_err() {
            break;
        }
        found.push(from_wide(&buf));
        i += 1;
    }
    unsafe { let _ = RegCloseKey(root); }
    let mut fallback: Option<String> = None;
    for sub in &found {
        let Some(k) = open_key(HKEY_LOCAL_MACHINE, &format!("{}\\{}", base, sub)) else { continue };
        let driver = reg_read(k, "Driver").map(|b| {
            let u16s: Vec<u16> = b.chunks_exact(2).map(|c| u16::from_le_bytes([c[0], c[1]])).collect();
            from_wide(&u16s)
        });
        unsafe { let _ = RegCloseKey(k); }
        let Some(dp) = open_key(HKEY_LOCAL_MACHINE, &format!("{}\\{}\\Device Parameters", base, sub)) else { continue };
        let name = reg_read(dp, "EDID").and_then(|e| parse_edid_name(&e));
        unsafe { let _ = RegCloseKey(dp); }
        if let Some(n) = name {
            if driver.as_deref().map(|d| d.eq_ignore_ascii_case(&driver_tail)).unwrap_or(false) {
                return Some(n);
            }
            fallback.get_or_insert(n);
        }
    }
    if found.len() == 1 { fallback } else { None }
}

// ---------------------------------------------------------------- Ekran numaralandırma

struct MonInfo {
    hmon: isize,
    device: String,
    primary: bool,
}

unsafe extern "system" fn enum_proc(hmon: HMONITOR, _hdc: HDC, _r: *mut RECT, lparam: LPARAM) -> BOOL {
    let list = &mut *(lparam.0 as *mut Vec<MonInfo>);
    let mut mi: MONITORINFOEXW = std::mem::zeroed();
    mi.monitorInfo.cbSize = std::mem::size_of::<MONITORINFOEXW>() as u32;
    if GetMonitorInfoW(hmon, &mut mi as *mut MONITORINFOEXW as *mut MONITORINFO).as_bool() {
        list.push(MonInfo {
            hmon: hmon.0 as isize,
            device: from_wide(&mi.szDevice),
            primary: mi.monitorInfo.dwFlags & 1 != 0, // MONITORINFOF_PRIMARY
        });
    }
    BOOL(1)
}

fn monitors() -> Vec<MonInfo> {
    let mut list: Vec<MonInfo> = vec![];
    unsafe {
        let _ = EnumDisplayMonitors(HDC::default(), None, Some(enum_proc), LPARAM(&mut list as *mut Vec<MonInfo> as isize));
    }
    list.sort_by(|a, b| a.device.cmp(&b.device));
    list
}

/// Aygıt adından (\\.\DISPLAY1) monitör DeviceID'si.
fn monitor_device_id(device: &str) -> Option<String> {
    let d = wide(device);
    let mut mon: DISPLAY_DEVICEW = unsafe { std::mem::zeroed() };
    mon.cb = std::mem::size_of::<DISPLAY_DEVICEW>() as u32;
    let ok = unsafe { EnumDisplayDevicesW(PCWSTR(d.as_ptr()), 0, &mut mon, 0) };
    if ok.as_bool() { Some(from_wide(&mon.DeviceID)) } else { None }
}

fn open_physical(hmon: isize) -> Option<(isize, String)> {
    unsafe {
        let h = HMONITOR(hmon as *mut c_void);
        let mut count: u32 = 0;
        if GetNumberOfPhysicalMonitorsFromHMONITOR(h, &mut count).is_err() || count == 0 {
            return None;
        }
        let mut arr = vec![PHYSICAL_MONITOR { hPhysicalMonitor: HANDLE::default(), szPhysicalMonitorDescription: [0; 128] }; count as usize];
        if GetPhysicalMonitorsFromHMONITOR(h, &mut arr).is_err() {
            return None;
        }
        for extra in arr.iter().skip(1) {
            let hp = extra.hPhysicalMonitor;
            let _ = DestroyPhysicalMonitor(hp);
        }
        let first = arr[0];
        let handle = first.hPhysicalMonitor;
        let desc_arr = first.szPhysicalMonitorDescription; // paketli alan: kopyala
        Some((handle.0 as isize, from_wide(&desc_arr)))
    }
}

pub fn enumerate() -> Vec<RawDisplay> {
    use super::display::Mode;
    let mons = monitors();
    let wmi_value = wmi_get(); // yalnızca dahili panellerde bulunur
    let mut wmi_assigned = false;
    let mut out = vec![];
    // Birincil ekran önce: dahili panel adayı
    let mut order: Vec<&MonInfo> = mons.iter().collect();
    order.sort_by_key(|m| !m.primary);
    let mut results: Vec<(String, RawDisplay)> = vec![];
    for m in order {
        let dev_id = monitor_device_id(&m.device).unwrap_or_else(|| m.device.clone());
        let phys = open_physical(m.hmon);
        let mut name = String::new();
        let mut handle = 0isize;
        if let Some((h, desc)) = phys {
            handle = h;
            if !desc.is_empty() && !desc.eq_ignore_ascii_case("Generic PnP Monitor") {
                name = desc;
            }
        }
        if name.is_empty() {
            name = edid_name(&dev_id).unwrap_or_default();
        }
        // DDC brightness okunabiliyor mu?
        // Açılışta ya da uykudan dönüşte ilk okuma tutmayabilir: yazılımsal karartmaya düşmeden önce yeniden dene.
        let mut has_ddc = false;
        if handle != 0 {
            for deneme in 0..3 {
                if deneme > 0 {
                    std::thread::sleep(std::time::Duration::from_millis(150));
                }
                let mut cur = 0u32;
                let mut max = 0u32;
                let ok = unsafe { GetVCPFeatureAndVCPFeatureReply(HANDLE(handle as *mut c_void), 0x10, None, &mut cur, Some(&mut max)) };
                if ok != 0 && max > 0 {
                    has_ddc = true;
                    break;
                }
            }
        }
        let mut hw = if has_ddc { Mode::Ddc } else { Mode::Software };
        let mut builtin = false;
        let mut internal_wmi = false;
        if !has_ddc && wmi_value.is_some() && !wmi_assigned {
            hw = Mode::Builtin;
            builtin = true;
            internal_wmi = true;
            wmi_assigned = true;
        }
        let id = if dev_id.starts_with("MONITOR\\") { dev_id.clone() } else { m.device.clone() };
        results.push((
            m.device.clone(),
            RawDisplay {
                id,
                name,
                builtin,
                native: Native { device: m.device.clone(), physical: Arc::new(Mutex::new(handle)), internal_wmi },
                hw,
            },
        ));
    }
    results.sort_by(|a, b| a.0.cmp(&b.0));
    for (_, r) in results {
        out.push(r);
    }
    out
}

pub fn signature() -> String {
    let mut v: Vec<String> = monitors().iter().map(|m| m.device.clone()).collect();
    v.sort();
    v.join("|")
}

/// DDC/CI yetenek dizgesi (dxva2). Salt okunur.
pub fn ddc_capabilities(n: &Native) -> Option<String> {
    let h = *n.physical.lock().unwrap();
    if h == 0 {
        return None;
    }
    let handle = HANDLE(h as *mut c_void);
    for _ in 0..3 {
        let mut len = 0u32;
        if unsafe { GetCapabilitiesStringLength(handle, &mut len) } != 0 && len > 1 {
            let mut buf = vec![0u8; len as usize];
            if unsafe { CapabilitiesRequestAndCapabilitiesReply(handle, &mut buf) } != 0 {
                let end = buf.iter().position(|b| *b == 0).unwrap_or(buf.len());
                return Some(String::from_utf8_lossy(&buf[..end]).to_string());
            }
        }
        std::thread::sleep(std::time::Duration::from_millis(100));
    }
    None
}

pub fn ddc_get(n: &Native, vcp: u8) -> Option<(i32, i32)> {
    let h = *n.physical.lock().unwrap();
    if h == 0 {
        return None;
    }
    let handle = HANDLE(h as *mut c_void);
    for _ in 0..3 {
        let mut cur = 0u32;
        let mut max = 0u32;
        let ok = unsafe { GetVCPFeatureAndVCPFeatureReply(handle, vcp, None, &mut cur, Some(&mut max)) };
        if ok != 0 && (max > 0 || vcp == 0x60) {
            return Some((cur as i32, max as i32));
        }
        std::thread::sleep(std::time::Duration::from_millis(55));
    }
    if vcp == 0x10 {
        // Yüksek seviyeli parlaklık API'si (bazı monitörler yalnız bunu destekler)
        let (mut min, mut cur, mut max) = (0u32, 0u32, 0u32);
        let ok = unsafe { GetMonitorBrightness(handle, &mut min, &mut cur, &mut max) };
        if ok != 0 && max > min {
            return Some(((cur - min) as i32, (max - min) as i32));
        }
    }
    None
}

pub fn ddc_set(n: &Native, vcp: u8, value: i32) -> bool {
    let h = *n.physical.lock().unwrap();
    if h == 0 {
        return false;
    }
    let handle = HANDLE(h as *mut c_void);
    for _ in 0..3 {
        if unsafe { SetVCPFeature(handle, vcp, value.max(0) as u32) } != 0 {
            return true;
        }
        std::thread::sleep(std::time::Duration::from_millis(55));
    }
    if vcp == 0x10 {
        return unsafe { SetMonitorBrightness(handle, value.max(0) as u32) } != 0;
    }
    false
}

pub fn builtin_get(n: &Native) -> Option<i32> {
    if n.internal_wmi { wmi_get() } else { None }
}
pub fn builtin_set(n: &Native, pct: i32) -> bool {
    n.internal_wmi && wmi_set(pct)
}

pub fn apply_gamma(n: &Native, r: f64, g: f64, b: f64) {
    let mut ramp = [[0u16; 256]; 3];
    for i in 0..256 {
        let x = i as f64 / 255.0 * 65535.0;
        ramp[0][i] = (x * r).round().clamp(0.0, 65535.0) as u16;
        ramp[1][i] = (x * g).round().clamp(0.0, 65535.0) as u16;
        ramp[2][i] = (x * b).round().clamp(0.0, 65535.0) as u16;
    }
    let dev = wide(&n.device);
    let display = wide("DISPLAY");
    unsafe {
        let hdc = CreateDCW(PCWSTR(display.as_ptr()), PCWSTR(dev.as_ptr()), PCWSTR::null(), None);
        if !hdc.is_invalid() {
            let _ = SetDeviceGammaRamp(hdc, ramp.as_ptr() as *const c_void);
            let _ = DeleteDC(hdc);
        }
    }
}

/// Önceki bir çalışmada bu uygulamanın bıraktığı düz (tüm kanallarda aynı oranlı) karartmayı siler.
/// Gamma tablosu uygulama kapansa da ekranda kalır; donanım parlaklığına geçildiğinde eski kısıt görüntüyü
/// sessizce loş tutardı. Kalibrasyon profili gibi doğrusal olmayan eğrilere dokunulmaz.
pub fn clear_stale_dim(n: &Native) {
    let dev = wide(&n.device);
    let display = wide("DISPLAY");
    unsafe {
        let hdc = CreateDCW(PCWSTR(display.as_ptr()), PCWSTR(dev.as_ptr()), PCWSTR::null(), None);
        if hdc.is_invalid() {
            return;
        }
        let mut ramp = [[0u16; 256]; 3];
        if GetDeviceGammaRamp(hdc, ramp.as_mut_ptr() as *mut c_void).as_bool() {
            let top = ramp[0][255] as f64;
            let scale = top / 65535.0;
            let uniform = scale > 0.04
                && scale < 0.995
                && (0..256).all(|i| {
                    let want = i as f64 / 255.0 * top;
                    (0..3).all(|c| (ramp[c][i] as f64 - want).abs() <= 400.0)
                });
            if uniform {
                apply_gamma(n, 1.0, 1.0, 1.0);
            }
        }
        let _ = DeleteDC(hdc);
    }
}

pub fn restore_gamma() {
    for m in monitors() {
        let n = Native { device: m.device, physical: Arc::new(Mutex::new(0)), internal_wmi: false };
        apply_gamma(&n, 1.0, 1.0, 1.0);
    }
}

/// Öndeki uygulamanın exe adı (küçük harf farkı gözetilmez).
pub fn foreground_app() -> Option<String> {
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.0.is_null() {
            return None;
        }
        let mut pid = 0u32;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        if pid == 0 {
            return None;
        }
        let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid).ok()?;
        let mut buf = [0u16; 520];
        let mut len = buf.len() as u32;
        let r = QueryFullProcessImageNameW(h, PROCESS_NAME_WIN32, PWSTR(buf.as_mut_ptr()), &mut len);
        let _ = CloseHandle(h);
        r.ok()?;
        let path = String::from_utf16_lossy(&buf[..len as usize]);
        path.rsplit('\\').next().map(|s| s.to_string())
    }
}

pub fn local_time() -> (String, String) {
    let t = unsafe { GetLocalTime() };
    (
        format!("{:02}:{:02}", t.wHour, t.wMinute),
        format!("{:04}-{:02}-{:02}", t.wYear, t.wMonth, t.wDay),
    )
}

pub fn attach_console() {
    unsafe {
        let _ = AttachConsole(ATTACH_PARENT_PROCESS);
    }
}

/// Görev çubuğu açık temada mı? (tepsi simgesi rengi için)
pub fn taskbar_is_light() -> bool {
    let sub = wide("Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize");
    let val = wide("SystemUsesLightTheme");
    let mut data: u32 = 0;
    let mut cb: u32 = std::mem::size_of::<u32>() as u32;
    let r = unsafe {
        RegGetValueW(
            HKEY_CURRENT_USER,
            PCWSTR(sub.as_ptr()),
            PCWSTR(val.as_ptr()),
            RRF_RT_REG_DWORD,
            None,
            Some(&mut data as *mut u32 as *mut c_void),
            Some(&mut cb),
        )
    };
    r.is_ok() && data == 1
}

/// Girişte başlat: HKCU\...\Run
pub fn set_login_item(enabled: bool) {
    let sub = wide("Software\\Microsoft\\Windows\\CurrentVersion\\Run");
    let name = wide("MonitorYoneticisi");
    let mut hkey = HKEY::default();
    unsafe {
        if RegOpenKeyExW(HKEY_CURRENT_USER, PCWSTR(sub.as_ptr()), 0, KEY_SET_VALUE, &mut hkey).is_err() {
            return;
        }
        if enabled {
            if let Ok(exe) = std::env::current_exe() {
                let cmd = format!("\"{}\"", exe.to_string_lossy());
                let w: Vec<u16> = wide(&cmd);
                let bytes = std::slice::from_raw_parts(w.as_ptr() as *const u8, w.len() * 2);
                let _ = RegSetValueExW(hkey, PCWSTR(name.as_ptr()), 0, REG_SZ, Some(bytes));
            }
        } else {
            let _ = RegDeleteValueW(hkey, PCWSTR(name.as_ptr()));
        }
        let _ = RegCloseKey(hkey);
    }
}
