//! Desteklenmeyen platformlar için boş arka uç (yalnızca derlemeyi sürdürmek için).
pub const MIN_SOFT_SCALE: f64 = 0.05;
#[derive(Clone)]
pub struct Native;
pub struct RawDisplay {
    pub id: String,
    pub name: String,
    pub builtin: bool,
    pub native: Native,
    pub hw: super::display::Mode,
}
pub fn enumerate() -> Vec<RawDisplay> { vec![] }
pub fn signature() -> String { String::new() }
pub fn ddc_get(_: &Native, _: u8) -> Option<(i32, i32)> { None }
pub fn ddc_capabilities(_: &Native) -> Option<String> { None }
pub fn ddc_set(_: &Native, _: u8, _: i32) -> bool { false }
pub fn builtin_get(_: &Native) -> Option<i32> { None }
pub fn builtin_set(_: &Native, _: i32) -> bool { false }
pub fn apply_gamma(_: &Native, _: f64, _: f64, _: f64) {}
pub fn clear_stale_dim(_: &Native) {}
pub fn restore_gamma() {}
pub fn foreground_app() -> Option<String> { None }
pub fn local_time() -> (String, String) { ("00:00".into(), "1970-01-01".into()) }
pub fn set_login_item(_: bool) {}

pub fn attach_console() {}
