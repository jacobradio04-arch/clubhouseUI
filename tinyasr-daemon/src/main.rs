// tinyasr-cli — GPL-3.0-or-later standalone daemon wrapper around the tinyasr library.
// PersianClub calls this as a separate process (license boundary: aggregation, not linking).
//
// File mode:  tinyasr-cli --model M.tzf --vad vad.onnx [--beam N] [--threads N] [--lang fa] <audio16k.wav>  [--out out.json]
//   prints one JSON object per line: {"text":..., "start":..., "end":..., "words":[{text,start,end}...]}
// Daemon mode: --daemon   reads JSON lines on stdin: {"op":"transcribe","wav":"path","beam":4}
//              replies one JSON line per request, or {"error":...} on failure.

use std::io::{Read, Write, BufRead};
use std::process::exit;

fn die(m: &str) -> ! { eprintln!("tinyasr-cli: {m}"); exit(2); }

// Minimal WAV reader: 16 kHz mono, 16-bit PCM or 32-bit float.
fn read_wav(path: &str) -> Vec<f32> {
    let mut buf = Vec::new();
    std::fs::File::open(path).and_then(|mut f| f.read_to_end(&mut buf)).unwrap_or_else(|e| die(&format!("open {path}: {e}")));
    let rd = |o: usize| -> u32 { u32::from_le_bytes([buf[o], buf[o+1], buf[o+2], buf[o+3]]) };
    let rd16 = |o: usize| -> u16 { u16::from_le_bytes([buf[o], buf[o+1]]) };
    if &buf[0..4] != b"RIFF" || &buf[8..12] != b"WAVE" { die("not a WAV file"); }
    let mut pos = 12usize;
    let (mut fmt, mut ch, mut rate, mut bits) = (0u16, 0u16, 0u32, 0u16);
    let mut data: Option<(usize, usize)> = None;
    while pos + 8 <= buf.len() {
        let id = &buf[pos..pos+4];
        let sz = rd(pos+4) as usize;
        let body = pos + 8;
        if id == b"fmt " {
            fmt = rd16(body); ch = rd16(body+2); rate = rd(body+4); bits = rd16(body+14);
        } else if id == b"data" {
            data = Some((body, sz.min(buf.len() - body)));
        }
        pos = body + sz + (sz & 1);
    }
    let (off, len) = data.unwrap_or_else(|| die("no data chunk"));
    if rate != 16000 || ch != 1 { die(&format!("need 16 kHz mono WAV (got {rate} Hz, {ch} ch) — convert with ffmpeg")); }
    let mut out = Vec::with_capacity(len / 2);
    match fmt {
        1 => match bits {
            16 => for s in buf[off..off+len].chunks_exact(2) { out.push(i16::from_le_bytes([s[0], s[1]]) as f32 / 32768.0); },
            8 => for &b in &buf[off..off+len] { out.push((b as f32 - 128.0) / 128.0); },
            32 => for s in buf[off..off+len].chunks_exact(4) { out.push(i32::from_le_bytes([s[0],s[1],s[2],s[3]]) as f32 / 2147483648.0); },
            b => die(&format!("unsupported PCM bits {b}")),
        },
        3 if bits == 32 => for s in buf[off..off+len].chunks_exact(4) { out.push(f32::from_le_bytes([s[0],s[1],s[2],s[3]])); },
        f => die(&format!("unsupported WAV format {f}")),
    }
    out
}

impl PieceOut {
    fn to_json(&self) -> String {
        let ws: Vec<String> = self.words.iter().map(|w| format!("{{\"text\":\"{}\",\"start\":{:.3},\"end\":{:.3}}}", esc(&w.text), w.start, w.end)).collect();
        format!("{{\"text\":\"{}\",\"start\":{:.3},\"end\":{:.3},\"words\":[{}]}}", esc(&self.text), self.start, self.end, ws.join(","))
    }
}
fn esc(s: &str) -> String {
    let mut o = String::with_capacity(s.len());
    for c in s.chars() { match c {
        '"' => o.push_str("\\\""), '\\' => o.push_str("\\\\"),
        '\n' => o.push_str("\\n"), '\r' => o.push_str("\\r"), '\t' => o.push_str("\\t"),
        c if (c as u32) < 0x20 => o.push_str(&format!("\\u{:04x}", c as u32)),
        c => o.push(c),
    }}
    o
}

pub struct PieceOut { text: String, start: f32, end: f32, words: Vec<tinyasr::Word> }

fn words_json(ws: &[tinyasr::Word]) -> String {
    let parts: Vec<String> = ws.iter().map(|w| format!("{{\"text\":\"{}\",\"start\":{:.3},\"end\":{:.3}}}", esc(&w.text), w.start, w.end)).collect();
    format!("[{}]", parts.join(","))
}

fn transcribe(models: &tinyasr::Models, pcm: &[f32], langs: &[&str], beam: usize) -> Vec<PieceOut> {
    let t0 = std::time::Instant::now();
    let mut tr = tinyasr::Transcription::new(models, langs, beam);
    // push in 10 s chunks like the streaming host would
    for c in pcm.chunks(16000 * 10) { tr.push(c); }
    tr.finish();
    let mut out = Vec::new();
    for words in tr {
        if words.is_empty() { continue; }
        let text: String = words.iter().fold(String::new(), |mut s, w| {
            if !w.join && !s.is_empty() { s.push(' '); }
            s.push_str(&w.text); s
        });
        out.push(PieceOut { text, start: words[0].start, end: words[words.len()-1].end, words });
    }
    eprintln!("# decode {} s audio in {:.2} s (RTF {:.3})", pcm.len() as f32 / 16000.0, t0.elapsed().as_secs_f32(), t0.elapsed().as_secs_f32() * 16000.0 / pcm.len() as f32);
    out
}

fn main() {
    let mut model = String::new(); let mut vad = String::new(); let mut audio = String::new();
    let mut beam = 4usize; let mut threads = 0usize; let mut lang = String::from("fa");
    let mut daemon = false; let mut out_path: Option<String> = None;
    let mut it = std::env::args().skip(1);
    while let Some(a) = it.next() {
        match a.as_str() {
            "--model" => model = it.next().unwrap_or_default(),
            "--vad" => vad = it.next().unwrap_or_default(),
            "--beam" => beam = it.next().and_then(|v| v.parse().ok()).unwrap_or(4),
            "--threads" => threads = it.next().and_then(|v| v.parse().ok()).unwrap_or(0),
            "--lang" => lang = it.next().unwrap_or_default(),
            "--daemon" => daemon = true,
            "--out" => out_path = it.next(),
            _ => audio = a,
        }
    }
    if model.is_empty() || vad.is_empty() { die("usage: tinyasr-cli --model M.tzf --vad vad.onnx <audio.wav | --daemon>"); }
    let mut models = tinyasr::Models::load_file(&model, &vad).unwrap_or_else(|e| die(&format!("load model: {e}")));
    if threads > 0 { models.set_threads(threads); }
    let langs: Vec<&str> = if lang.is_empty() { vec![] } else { lang.split(',').collect() };

    if daemon {
        let stdin = std::io::stdin();
        let mut out = std::io::stdout();
        for line in stdin.lock().lines() {
            let line = match line { Ok(l) => l, Err(_) => break };
            if line.trim().is_empty() { continue; }
            // tiny inline JSON parse: {"op":"transcribe","wav":"...","beam":N}
            let get = |k: &str| -> Option<String> {
                let pat = format!("\"{k}\"");
                if let Some(i) = line.find(&pat) {
                    let rest = &line[i + pat.len()..];
                    if let Some(c) = rest.find(':') {
                        let r = rest[c+1..].trim_start();
                        if let Some(stripped) = r.strip_prefix('"') {
                            let e = stripped.find('"')?;
                            return Some(stripped[..e].replace("\\\"", "\"").replace("\\\\", "\\"));
                        }
                        let e = r.find(|ch: char| ch == ',' || ch == '}').unwrap_or(r.len());
                        return Some(r[..e].trim().to_string());
                    }
                }
                None
            };
            let op = get("op").unwrap_or_default();
            let resp = if op == "ping" {
                format!("{{\"ok\":true,\"version\":{}}}", tinyasr::version())
            } else if op == "transcribe" {
                match get("wav") {
                    Some(wav) if !wav.is_empty() => {
                        let b = get("beam").and_then(|s| s.parse::<usize>().ok()).unwrap_or(beam);
                        let l: Vec<String> = get("lang").map(|s| if s.is_empty() { langs.iter().map(|x| x.to_string()).collect() } else { s.split(',').map(|x| x.to_string()).collect() }).unwrap_or_else(|| langs.iter().map(|x| x.to_string()).collect());
                        let lref: Vec<&str> = l.iter().map(|x| x.as_str()).collect();
                        let pcm = read_wav(&wav);
                        let pieces = transcribe(&models, &pcm, &lref, b);
                        let arr: Vec<String> = pieces.iter().map(|p| p.to_json()).collect();
                        format!("[{}]", arr.join(","))
                    }
                    _ => "{\"error\":\"missing wav\"}".into(),
                }
            } else { "{\"error\":\"unknown op\"}".into() };
            let _ = writeln!(out, "{resp}");
            let _ = out.flush();
        }
    } else {
        let pcm = read_wav(&audio);
        let pieces = transcribe(&models, &pcm, &langs, beam);
        match out_path {
            Some(p) => { let mut f = std::fs::File::create(p).unwrap(); let arr: Vec<String> = pieces.iter().map(|p| p.to_json()).collect(); let _ = writeln!(f, "[{}]", arr.join(",")); }
            None => for p in &pieces { let _ = writeln!(std::io::stdout(), "{}", p.to_json()); },
        }
    }
}
