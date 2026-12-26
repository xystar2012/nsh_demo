//! Native helpers for the toolbox: screen capture and system-backed utilities.

use std::fs;
use std::path::PathBuf;

use image::ImageEncoder;
use nsh_core::prelude::*;

#[native_module("toolbox-native")]
fn native(registry: &mut Registry) {
    registry.module::<ScreenCapture>();
}

fn capture_dir() -> PathBuf {
    let mut path = dirs::cache_dir().unwrap_or_else(std::env::temp_dir);
    path.push("com.example.toolbox");
    path.push("captures");
    let _ = fs::create_dir_all(&path);
    path
}

fn encode_png_rgba(width: u32, height: u32, rgba: &[u8]) -> Result<Vec<u8>, String> {
    let mut buf = Vec::new();
    let encoder = image::codecs::png::PngEncoder::new(&mut buf);
    encoder
        .write_image(rgba, width, height, image::ExtendedColorType::Rgba8)
        .map_err(|e| e.to_string())?;
    Ok(buf)
}

/// Screen capture for the screenshot widget.
#[module]
pub struct ScreenCapture;

#[module]
impl ScreenCapture {
    /// Captures the primary display and writes a PNG; returns the absolute path.
    pub fn capture_primary() -> Result<String, String> {
        let screens = screenshots::Screen::all().map_err(|e| e.to_string())?;
        let screen = screens
            .into_iter()
            .find(|s| s.display_info.is_primary)
            .or_else(|| screenshots::Screen::all().ok()?.into_iter().next())
            .ok_or_else(|| "no display".to_string())?;
        let image = screen
            .capture()
            .map_err(|e| e.to_string())?;
        let width = image.width();
        let height = image.height();
        let png = encode_png_rgba(width, height, image.as_raw())?;
        let file = capture_dir().join(format!(
            "screen-{}.png",
            chrono::Local::now().format("%Y%m%d-%H%M%S")
        ));
        fs::write(&file, png).map_err(|e| e.to_string())?;
        Ok(file.to_string_lossy().into_owned())
    }

    /// Captures one display by index (0 is the first screen).
    pub fn capture_display(index: u32) -> Result<String, String> {
        let screens = screenshots::Screen::all().map_err(|e| e.to_string())?;
        let screen = screens
            .get(index as usize)
            .ok_or_else(|| "display index out of range".to_string())?;
        let image = screen
            .capture()
            .map_err(|e| e.to_string())?;
        let width = image.width();
        let height = image.height();
        let png = encode_png_rgba(width, height, image.as_raw())?;
        let file = capture_dir().join(format!(
            "display{index}-{}.png",
            chrono::Local::now().format("%Y%m%d-%H%M%S")
        ));
        fs::write(&file, png).map_err(|e| e.to_string())?;
        Ok(file.to_string_lossy().into_owned())
    }

    /// How many displays are available.
    pub fn display_count() -> u32 {
        screenshots::Screen::all()
            .map(|s| s.len() as u32)
            .unwrap_or(1)
    }
}