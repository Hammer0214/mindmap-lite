/**
 * 单一版本来源：`package.json` 的 version。
 * Cargo.toml / tauri.conf.json 由 Tauri 构建时读取，前端一律用这里的值，
 * 避免像 `.xmind` 的 metadata 那样各写一份、改版本时漏掉。
 */
import { version } from '../../package.json';

export const APP_VERSION: string = version;
