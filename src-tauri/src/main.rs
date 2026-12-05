#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.first().map(|a| a.starts_with('-')).unwrap_or(false) {
        // Windows'ta GUI alt sistemi konsola yazamaz; üst konsola bağlan.
        monitor_yoneticisi_lib::plat::attach_console();
        if let Some(code) = monitor_yoneticisi_lib::cli::run(&args) {
            std::process::exit(code);
        }
    }
    monitor_yoneticisi_lib::run();
}
