use std::collections::HashMap;
use std::path::{Component, Path, PathBuf};
use std::sync::OnceLock;
use std::time::Duration;

const BROWSER_USER_AGENT: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

static HTTP_CLIENT: OnceLock<Result<reqwest::Client, String>> = OnceLock::new();

fn get_http_client() -> Result<&'static reqwest::Client, String> {
  let client_result = HTTP_CLIENT.get_or_init(|| {
    reqwest::Client::builder()
      .timeout(Duration::from_secs(8))
      .http1_only()
      .pool_max_idle_per_host(6)
      .user_agent(BROWSER_USER_AGENT)
      .build()
      .map_err(|e| e.to_string())
  });

  client_result.as_ref().map_err(Clone::clone)
}

fn sanitize_file_name(file_name: &str) -> Result<String, String> {
  let trimmed = file_name.trim();
  if trimmed.is_empty() {
    return Err("File name cannot be empty".to_string());
  }

  let sanitized: String = trimmed
    .chars()
    .map(|c| match c {
      '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
      _ => c,
    })
    .collect();

  if sanitized == "." || sanitized == ".." {
    return Err("Invalid file name".to_string());
  }

  Ok(sanitized)
}

fn validate_sub_folder(sub_folder: &str) -> Result<&Path, String> {
  let path = Path::new(sub_folder);
  for component in path.components() {
    match component {
      Component::Normal(_) => {}
      _ => return Err("Invalid subfolder path".to_string()),
    }
  }
  Ok(path)
}

fn json_error_string(message: impl Into<String>) -> String {
  serde_json::json!({ "error": message.into() }).to_string()
}

#[tauri::command]
fn save_file(file_name: String, content: Vec<u8>) -> Result<String, String> {
  let safe_name = sanitize_file_name(&file_name)?;
  let file_path = rfd::FileDialog::new()
    .set_file_name(&safe_name)
    .save_file();

  match file_path {
    Some(path) => {
      std::fs::write(&path, content).map_err(|e| e.to_string())?;
      Ok(path.to_string_lossy().into_owned())
    }
    None => Err("Save cancelled".to_string()),
  }
}

#[tauri::command]
#[cfg_attr(target_os = "windows", allow(unused_variables))]
fn custom_relaunch(app: tauri::AppHandle) -> Result<(), String> {
  #[cfg(target_os = "windows")]
  {
    let current_exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let exe_str = current_exe.to_string_lossy().into_owned();
    let cmd_str = format!("timeout /t 2 > NUL && start \"\" \"{}\"", exe_str);
    std::process::Command::new("cmd.exe")
      .args(["/C", &cmd_str])
      .spawn()
      .map_err(|e| e.to_string())?;
    std::process::exit(0);
  }

  #[cfg(not(target_os = "windows"))]
  {
    app.restart();
  }
}

#[tauri::command]
fn pick_directory() -> Result<String, String> {
  let dir_path = rfd::FileDialog::new().pick_folder();

  match dir_path {
    Some(path) => Ok(path.to_string_lossy().into_owned()),
    None => Err("Directory selection cancelled".to_string()),
  }
}

#[tauri::command]
fn save_file_to_dir(
  base_dir: String,
  sub_folder: Option<String>,
  file_name: String,
  content: Vec<u8>,
) -> Result<String, String> {
  let safe_name = sanitize_file_name(&file_name)?;
  let mut path = PathBuf::from(&base_dir);
  if let Some(sub) = sub_folder {
    if !sub.trim().is_empty() {
      path.push(validate_sub_folder(sub.trim())?);
    }
  }
  std::fs::create_dir_all(&path).map_err(|e| e.to_string())?;
  path.push(safe_name);
  std::fs::write(&path, content).map_err(|e| e.to_string())?;
  Ok(path.to_string_lossy().into_owned())
}

#[tauri::command]
fn overwrite_file(file_path: String, content: Vec<u8>) -> Result<(), String> {
  if let Some(parent) = Path::new(&file_path).parent() {
    std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }
  std::fs::write(&file_path, content).map_err(|e| e.to_string())
}

#[tauri::command]
async fn detect_my_ip() -> Result<String, String> {
  let client = get_http_client()?;

  let res = client
    .get("https://api.ipify.org?format=json")
    .timeout(Duration::from_secs(5))
    .send()
    .await
    .map_err(|e| e.to_string())?;

  let status = res.status();
  let body = res.text().await.map_err(|e| e.to_string())?;
  if !status.is_success() {
    return Err(format!("HTTP error {}", status.as_u16()));
  }
  Ok(body)
}

#[tauri::command]
async fn fetch_ip_data(
  url: String,
  headers: Option<HashMap<String, String>>,
) -> Result<String, String> {
  let client = get_http_client()?;
  let mut req = client.get(&url).timeout(Duration::from_secs(8));

  if let Some(h) = headers {
    for (k, v) in h {
      req = req.header(k, v);
    }
  }

  let res = req.send().await.map_err(|e| e.to_string())?;
  let status = res.status();
  let body = res.text().await.map_err(|e| e.to_string())?;

  if !status.is_success() {
    return Err(format!("HTTP error {}", status.as_u16()));
  }

  Ok(body)
}

#[derive(serde::Deserialize)]
struct BatchRequest {
  url: String,
  headers: Option<HashMap<String, String>>,
}

#[tauri::command]
async fn fetch_ip_batch(requests: Vec<BatchRequest>) -> Result<Vec<String>, String> {
  let client = get_http_client()?.clone();
  let mut handles = Vec::with_capacity(requests.len());

  for (i, req_data) in requests.into_iter().enumerate() {
    let c = client.clone();
    let handle = tokio::spawn(async move {
      if i > 0 {
        tokio::time::sleep(Duration::from_millis((i as u64) * 150)).await;
      }
      let mut req = c.get(&req_data.url).timeout(Duration::from_secs(8));
      if let Some(h) = req_data.headers {
        for (k, v) in h {
          req = req.header(k, v);
        }
      }
      match req.send().await {
        Ok(res) => {
          let status = res.status();
          if !status.is_success() {
            json_error_string(format!("HTTP error {}", status.as_u16()))
          } else {
            match res.text().await {
              Ok(body) => body,
              Err(e) => json_error_string(e.to_string()),
            }
          }
        }
        Err(e) => json_error_string(e.to_string()),
      }
    });
    handles.push(handle);
  }

  let mut results = Vec::with_capacity(handles.len());
  for handle in handles {
    match handle.await {
      Ok(body) => results.push(body),
      Err(e) => results.push(json_error_string(e.to_string())),
    }
  }

  Ok(results)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  // Install ring as the default rustls CryptoProvider for reqwest 0.13 (rustls-no-provider + platform verifier).
  // Intentionally uses ring (matching tauri-plugin-updater) to avoid aws-lc-sys CMake/NASM build issues on Windows/macOS cross-builds.
  #[allow(deprecated)]
  let _ = rustls::crypto::ring::default_provider().install_default();

  #[cfg(target_os = "windows")]
  {
    // Add a 1.2-second startup delay on Windows to ensure that any preceding instance
    // (such as one being replaced/restarted by the auto-updater) has fully exited
    // and released its WebView2 user data directory locks.
    std::thread::sleep(Duration::from_millis(1200));
  }

  tauri::Builder::default()
    .plugin(tauri_plugin_log::Builder::default().build())
    .plugin(tauri_plugin_process::init())
    .invoke_handler(tauri::generate_handler![
      save_file,
      custom_relaunch,
      overwrite_file,
      pick_directory,
      save_file_to_dir,
      fetch_ip_data,
      fetch_ip_batch,
      detect_my_ip
    ])
    .setup(|app| {
      #[cfg(desktop)]
      app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
