#!/bin/sh
set -eu
cd "$(dirname "$0")"
. ./stage.sh
mv "$payload/electron" "$payload/antlered-task"
mkdir -p "$work/usr/bin" "$work/usr/share/applications" "$work/usr/share/pixmaps"
ln -s /opt/antlered-task/antlered-task "$work/usr/bin/antlered-task"
cp cut.png "$work/usr/share/pixmaps/antlered-task.png"
cat > "$work/usr/share/applications/antlered-task.desktop" <<'ENTRY'
[Desktop Entry]
Name=Antlered Task
Exec=/opt/antlered-task/antlered-task %U
Icon=antlered-task
Type=Application
Terminal=false
Categories=Office;Utility;
StartupWMClass=antlered-task
ENTRY
cat > "$work/.PKGINFO" <<INFO
pkgname = antlered-task
pkgbase = antlered-task
pkgver = 1.0.0beta10-1
pkgdesc = Antlered Task offline desktop client
builddate = $(date +%s)
packager = Antlered Task
size = $(du -sb "$work"|cut -f1)
arch = x86_64
license = custom
depend = gtk3
depend = nss
depend = alsa-lib
depend = libxss
depend = libxtst
depend = libxkbcommon
depend = libdrm
depend = mesa
depend = libxcomposite
depend = dbus
depend = libcups
depend = libxrandr
depend = libxdamage
depend = libxfixes
depend = libxcb
depend = nspr
depend = libsecret
INFO
tar --owner=root --group=root --zstd -cf "$out/antlered-task-1.0.0beta10-1-x86_64.pkg.tar.zst" -C "$work" .PKGINFO opt usr
