#!/bin/sh
set -eu
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
mkdir -p "$d/usr/bin" "$d/usr/share/applications"
cat > "$d/usr/bin/relay" <<'END'
#!/bin/sh
set -eu
f="${XDG_CONFIG_HOME:-$HOME/.config}/relay/server"
if [ ! -s "$f" ] || [ "${1:-}" = "--setup" ];then
 url=$(zenity --entry --title="Antlered Task" --text='Your Antlered Task HTTPS server address')
 printf '%s\n' "$url" | grep -Eq '^https://[a-zA-Z0-9.-]+(:[0-9]+)?/?$' || exit 1
 mkdir -p "$(dirname "$f")"
 printf '%s\n' "$url" > "$f"
fi
exec chromium --app="$(cat "$f")"
END
chmod 755 "$d/usr/bin/relay"
mkdir -p "$d/usr/share/pixmaps"
install -m644 cut.png "$d/usr/share/pixmaps/antlered-task.png"
cat > "$d/usr/share/applications/relay.desktop" <<'END'
[Desktop Entry]
Type=Application
Name=Antlered Task
Exec=relay
Icon=antlered-task
Categories=Office;
END
cat > "$d/.PKGINFO" <<END
pkgname = relay-desktop
pkgbase = relay-desktop
pkgver = 1.0.0beta3-1
pkgdesc = Antlered Task desktop launcher
arch = any
size = $(du -sb "$d/usr"|cut -f1)
builddate = $(date +%s)
depend = chromium
depend = zenity
END
tar --owner=root --group=root --zstd -cf relay-desktop-1.0.0beta3-1-any.pkg.tar.zst -C "$d" .PKGINFO usr
