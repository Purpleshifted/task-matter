#!/usr/bin/env bash
# Task Matter round player on a Raspberry Pi with the Waveshare 3.4inch DSI LCD (C) (round, 800x800, touch).
#
# Run once on the Pi (Raspberry Pi OS with desktop, Bookworm or Trixie), signed in as the desktop user, not as root:
#   curl -fsSL https://task-matter-psi.vercel.app/pi | bash -s -- LINKCODE
# LINKCODE is the code shown on /device under "Send to the Raspberry Pi". Leave it out to show the player without a link.
#
# What it does:
#   1. adds the round panel to /boot/firmware/config.txt (a backup is kept next to it)
#   2. turns off screen blanking, logs the desktop in by itself, sets the time zone (TM_TZ, default Asia/Seoul)
#   3. installs ~/.local/bin/tm-kiosk, which opens the player full screen in Chromium and opens it again if it ever closes
#   4. starts tm-kiosk with the desktop (labwc, wayfire or X11 autostart; a lock keeps it to one copy)
#
# Later, over ssh:
#   tm-kiosk --set NEWCODE     follow another link code (the player restarts)
#   tm-kiosk --restart         reload the player
#   tm-kiosk --off             stop it and take it out of the autostart (tm-kiosk --on puts it back)
#   TM_HOST=https://<preview>.vercel.app tm-kiosk --set CODE   use another deployment
#   TM_GPU=hardware tm-kiosk --restart                      test the native GPU for this launch
#   tm-kiosk --gpu hardware    keep the native GPU (VC4) from now on (tm-kiosk --gpu swiftshader goes back to CPU drawing)
# Options for this script: --dsi0 (the panel is on the Pi 5's other display port), --no-reboot.
set -euo pipefail

CODE="" DSI="" REBOOT_OK=1
for a in "$@"; do
  case "$a" in
    --dsi0) DSI=",dsi0" ;;
    --no-reboot) REBOOT_OK=0 ;;
    -*) echo "unknown option $a" >&2; exit 2 ;;
    *) CODE="$a" ;;
  esac
done
if [ -n "$CODE" ] && ! [[ "$CODE" =~ ^[a-z0-9]{8,24}$ ]]; then echo "That does not look like a link code: $CODE" >&2; exit 2; fi
if [ "$(id -u)" = 0 ]; then echo "Run this as the desktop user (not with sudo); it asks for sudo itself." >&2; exit 2; fi
HOST="${TM_HOST:-https://task-matter-psi.vercel.app}"
TZ_WANT="${TM_TZ:-Asia/Seoul}"
CONF="$HOME/.config/task-matter"
NEED_REBOOT=0

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

# ---------- 1. the round panel ----------
say "1/4  Round display (Waveshare 3.4inch DSI LCD (C))"
CFG=/boot/firmware/config.txt; [ -f "$CFG" ] || CFG=/boot/config.txt
if grep -q '^dtoverlay=vc4-kms-dsi-waveshare-panel,3_4_inch' "$CFG"; then
  echo "already in $CFG"
else
  sudo cp "$CFG" "$CFG.before-task-matter"
  {
    echo ""
    echo "# Task Matter: Waveshare 3.4inch DSI LCD (C), round 800x800"
    echo "[all]"
    grep -q '^dtoverlay=vc4-kms-v3d' "$CFG" || echo "dtoverlay=vc4-kms-v3d"
    echo "dtoverlay=vc4-kms-dsi-waveshare-panel,3_4_inch${DSI}"
  } | sudo tee -a "$CFG" >/dev/null
  echo "added to $CFG (backup: $CFG.before-task-matter)"
  NEED_REBOOT=1
fi

# ---------- 2. no blanking, desktop logs in by itself, time zone ----------
say "2/4  Screen stays on, desktop logs in by itself, time zone $TZ_WANT"
if command -v raspi-config >/dev/null; then
  sudo raspi-config nonint do_blanking 1 || true          # 1 = blanking off
  sudo raspi-config nonint do_boot_behaviour B4 || true   # B4 = desktop, logged in automatically
fi
sudo timedatectl set-timezone "$TZ_WANT" || true

# ---------- 3. the launcher ----------
say "3/4  Player launcher (~/.local/bin/tm-kiosk)"
mkdir -p "$HOME/.local/bin" "$CONF"
echo "$HOST" > "$CONF/host"
echo "$CODE" > "$CONF/code"
cat > "$HOME/.local/bin/tm-kiosk" <<'KIOSK'
#!/usr/bin/env bash
# Task Matter round player: Chromium full screen on /play, opened again if it closes. See /pi on the site.
CONF="$HOME/.config/task-matter"
host() { [ -n "${TM_HOST:-}" ] && echo "$TM_HOST" || cat "$CONF/host" 2>/dev/null || echo https://task-matter-psi.vercel.app; }
# stop the running loop first, however it was started (the desktop autostart runs plain "tm-kiosk", --restart runs "tm-kiosk --run"),
# then its Chromium; otherwise the old loop opens Chromium again with its old flags and keeps the lock
stop() {
  for p in $(pgrep -f -- '/tm-kiosk( --run)?$' || true); do [ "$p" = "$$" ] || kill "$p" 2>/dev/null || true; done
  pkill -f -- "--user-data-dir=$CONF/chromium" 2>/dev/null || true
}
start() { nohup "$0" --run >/dev/null 2>&1 & }
case "${1:-}" in
  --set)
    [[ "${2:-}" =~ ^[a-z0-9]{8,24}$ ]] || { echo "usage: tm-kiosk --set LINKCODE" >&2; exit 2; }
    echo "$2" > "$CONF/code"; host > "$CONF/host"; stop; sleep 1; [ -f "$CONF/off" ] || start; echo "following $2"; exit 0 ;;
  --restart) stop; sleep 1; start; exit 0 ;;
  --off) touch "$CONF/off"; stop; echo "player off (tm-kiosk --on to bring it back)"; exit 0 ;;
  --on) rm -f "$CONF/off"; start; echo "player on"; exit 0 ;;
  --url) c=$(cat "$CONF/code" 2>/dev/null); echo "$(host)/play?gl1=1${c:+&k=$c}"; exit 0 ;;
  --gpu)
    [[ "${2:-}" =~ ^(hardware|swiftshader)$ ]] || { echo "usage: tm-kiosk --gpu hardware|swiftshader" >&2; exit 2; }
    echo "$2" > "$CONF/gpu"; stop; sleep 1; [ -f "$CONF/off" ] || start; echo "drawing with: $2"; exit 0 ;;
  --run|"") ;;
  *) echo "usage: tm-kiosk [--set CODE | --gpu hardware|swiftshader | --restart | --off | --on | --url]" >&2; exit 2 ;;
esac
[ -f "$CONF/off" ] && exit 0
exec 9>"${XDG_RUNTIME_DIR:-/tmp}/tm-kiosk.lock"; flock -w 6 9 || exit 0
B=$(command -v chromium || command -v chromium-browser || true)
[ -n "$B" ] || { echo "Chromium is not installed: sudo apt install chromium" >&2; exit 1; }
# after a GPU crash Chromium refuses WebGL to the site until it restarts ("WebGL 1 context unavailable" in the player's report);
# these two let it start the GPU process again and keep WebGL allowed, so a reload of the page brings the player back
GPU_FLAGS=(--disable-gpu-process-crash-limit --disable-domain-blocking-for-3d-apis)
# TM_GPU for one launch, else what tm-kiosk --gpu kept, else SwiftShader (CPU)
GPU="${TM_GPU:-$(cat "$CONF/gpu" 2>/dev/null || echo swiftshader)}"
if [ "$GPU" != hardware ]; then
  # on the CPU a frame or a first shader compile takes seconds; Chromium's GPU watchdog took that for a hang and killed the GPU
  # process ("WebGL context lost", and a shader "failed" with an empty log just before)
  GPU_FLAGS+=(--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --disable-gpu-watchdog)
fi
# wait for the network (up to a minute) so the first page is not an error page
for _ in $(seq 30); do getent hosts "$(host | sed -E 's#^https?://([^/]+).*#\1#')" >/dev/null && break; sleep 2; done
while [ ! -f "$CONF/off" ]; do
  c=$(cat "$CONF/code" 2>/dev/null); URL="$(host)/play?gl1=1${c:+&k=$c}"
  "$B" --kiosk --noerrdialogs --disable-infobars --no-first-run --disable-session-crashed-bubble --disable-translate \
    --password-store=basic --overscroll-history-navigation=0 "${GPU_FLAGS[@]}" \
    --disable-pinch --disable-features=TranslateUI --check-for-update-interval=31536000 \
    --user-data-dir="$CONF/chromium" "$URL" >/dev/null 2>&1 9>&- || true
  sleep 3 9>&-
done
KIOSK
chmod +x "$HOME/.local/bin/tm-kiosk"
rm -f "$CONF/off"

# ---------- 4. start with the desktop ----------
say "4/4  Start with the desktop"
LINE="$HOME/.local/bin/tm-kiosk &"
mkdir -p "$HOME/.config/labwc" "$HOME/.config/autostart"
grep -qF "tm-kiosk" "$HOME/.config/labwc/autostart" 2>/dev/null || echo "$LINE" >> "$HOME/.config/labwc/autostart"
cat > "$HOME/.config/autostart/tm-kiosk.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=Task Matter player
Exec=$HOME/.local/bin/tm-kiosk
X-GNOME-Autostart-enabled=true
DESK
if [ -f "$HOME/.config/wayfire.ini" ] && ! grep -q "tm-kiosk" "$HOME/.config/wayfire.ini"; then
  if grep -q '^\[autostart\]' "$HOME/.config/wayfire.ini"; then
    sed -i "/^\[autostart\]/a tm = $HOME/.local/bin/tm-kiosk" "$HOME/.config/wayfire.ini"
  else
    printf '\n[autostart]\ntm = %s\n' "$HOME/.local/bin/tm-kiosk" >> "$HOME/.config/wayfire.ini"
  fi
fi
command -v chromium >/dev/null || command -v chromium-browser >/dev/null || sudo apt-get install -y chromium

say "Done. The player opens: $("$HOME/.local/bin/tm-kiosk" --url)"
if [ "$NEED_REBOOT" = 1 ] && [ "$REBOOT_OK" = 1 ]; then
  echo "Restarting in 5 seconds so the round display comes on (Ctrl+C to stop)…"; sleep 5; sudo reboot
elif [ "$NEED_REBOOT" = 1 ]; then
  echo "Restart the Pi so the round display comes on: sudo reboot"
else
  "$HOME/.local/bin/tm-kiosk" --restart
fi
