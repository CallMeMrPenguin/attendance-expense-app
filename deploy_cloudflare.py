#!/usr/bin/env python3
"""Deploy CHẤM CÔNG to Cloudflare Workers (Static Assets ./out + D1 SQLite)."""

import json
import os
import re
import subprocess
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
WRANGLER_TOML = os.path.join(ROOT_DIR, "wrangler.toml")
DB_NAME = "chamcong-db"


def run_cmd(cmd, capture=False, extra_env=None):
    print(f"\n> {cmd}")
    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"
    if extra_env:
        env.update(extra_env)

    if capture:
        res = subprocess.run(
            cmd,
            cwd=ROOT_DIR,
            shell=True,
            env=env,
            text=True,
            encoding="utf-8",
            errors="replace",
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
        )
        return res.returncode, res.stdout or ""
    else:
        res = subprocess.run(
            cmd,
            cwd=ROOT_DIR,
            shell=True,
            env=env,
        )
        return res.returncode, ""


def ensure_d1_in_wrangler():
    with open(WRANGLER_TOML, "r", encoding="utf-8") as f:
        content = f.read()

    if "[[d1_databases]]" in content and re.search(r'database_id\s*=\s*"[a-f0-9-]+"', content):
        print("[OK] wrangler.toml đã cấu hình [[d1_databases]].")
        return

    print(f"[1/5] Kiểm tra hoặc tạo Cloudflare D1 Database ({DB_NAME})...")
    code, out = run_cmd("npx wrangler d1 list --json", capture=True)
    db_id = None

    if code == 0:
        try:
            match = re.search(r"\[.*\]", out, re.DOTALL)
            if match:
                for item in json.loads(match.group(0)):
                    if item.get("name") == DB_NAME:
                        db_id = item.get("uuid")
                        break
        except Exception:
            pass

    if not db_id:
        code, out = run_cmd(f"npx wrangler d1 create {DB_NAME}", capture=True)
        print(out)
        m = re.search(r'database_id\s*[:=]\s*"([a-f0-9-]+)"', out, re.IGNORECASE)
        if not m:
            m = re.search(r'"uuid"\s*:\s*"([a-f0-9-]+)"', out, re.IGNORECASE)
        if m:
            db_id = m.group(1)

    if not db_id:
        print("[LỖI] Không lấy được D1 database_id. Kiểm tra đăng nhập `npx wrangler login`.")
        sys.exit(1)

    d1_block = (
        f"\n[[d1_databases]]\n"
        f'binding = "DB"\n'
        f'database_name = "{DB_NAME}"\n'
        f'database_id = "{db_id}"\n'
    )
    with open(WRANGLER_TOML, "w", encoding="utf-8") as f:
        f.write(content.strip() + "\n" + d1_block)
    print(f"[OK] Đã gắn D1 {DB_NAME} ({db_id}) vào wrangler.toml.")


def main():
    print("======================================================")
    print("  DEPLOY CHẤM CÔNG LÊN CLOUDFLARE WORKER + D1 SQLITE  ")
    print("======================================================")

    code, out = run_cmd("npx wrangler whoami", capture=True)
    if code != 0 or "not authenticated" in out.lower():
        print("[!] Vui lòng đăng nhập Cloudflare...")
        run_cmd("npx wrangler login")

    ensure_d1_in_wrangler()

    print("\n[2/5] Đảm bảo schema SQLite chuẩn trên Cloudflare D1...")
    code, out = run_cmd(f"npx wrangler d1 execute {DB_NAME} --remote --file=./schema.sql --yes", capture=True)
    if code != 0:
        print(out)
        print("[LỖI] Áp dụng schema.sql lên D1 thất bại.")
        sys.exit(1)
    print("[OK] Schema SQLite đã đồng bộ lên Cloudflare D1.")

    print("\n[3/5] Đang build static export Next.js (./out)...")
    code, _ = run_cmd("npm run build", extra_env={"CLOUDFLARE_EXPORT": "1"})
    if code != 0:
        print("[LỖI] Build static export thất bại.")
        sys.exit(1)

    print("\n[4/5] Đang deploy Cloudflare Worker + Assets + D1...")
    code, _ = run_cmd("npx wrangler deploy")
    if code != 0:
        print("[LỖI] Deploy Cloudflare thất bại.")
        sys.exit(1)

    print("\n[5/5] Khôi phục bản build Next.js local (.next có đủ /api/* routes)...")
    restore_code, _ = run_cmd("npm run build", extra_env={"CLOUDFLARE_EXPORT": "0"})
    if restore_code == 0:
        try:
            with open(os.path.join(ROOT_DIR, ".next", ".build_root"), "w", encoding="utf-8") as f:
                f.write(os.path.realpath(ROOT_DIR))
        except Exception:
            pass
        print("[OK] Đã khôi phục bản build local (.next).")
    else:
        print("[CẢNH BÁO] Không thể khôi phục .next ngay (có thể server local đang giữ file). start.py sẽ tự build lại khi khởi động.")

    print("\n[HOÀN TẤT] Đã triển khai thành công lên Cloudflare Workers + D1!")


if __name__ == "__main__":
    main()
