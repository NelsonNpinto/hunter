#!/bin/bash
set -e

EMULATOR_PATH="$HOME/Library/Android/sdk/emulator/emulator"
AVD_NAME="Medium_Phone_API_36.0"

echo ">>> Resetting ADB..."
adb kill-server 2>/dev/null || true
pkill -f "emulator" 2>/dev/null || true
pkill -f "qemu-system" 2>/dev/null || true
sleep 1
adb start-server

# Clear lock files from previous crashed sessions
rm -f "$HOME/.android/avd/Medium_Phone.avd/"*.lock 2>/dev/null || true
rm -f "$HOME/.android/avd/Medium_Phone.avd/tmpAdbCmds" 2>/dev/null || true

echo ">>> Starting emulator (cold boot, no snapshots)..."
nohup "$EMULATOR_PATH" \
  "@$AVD_NAME" \
  -no-snapshot-load \
  -no-snapshot-save \
  -gpu swiftshader_indirect \
  -memory 1536 \
  > /tmp/emulator.log 2>&1 &

echo ">>> Waiting for emulator to appear on ADB..."
for i in $(seq 1 30); do
  sleep 3
  STATUS=$(adb devices 2>/dev/null | grep emulator | awk '{print $2}')
  if [ "$STATUS" = "device" ] || [ "$STATUS" = "offline" ]; then
    echo "    Found emulator (${STATUS}) after $((i*3))s"
    break
  fi
done

echo ">>> Waiting for Android to fully boot (sys.boot_completed=1)..."
for i in $(seq 1 60); do
  sleep 3
  BOOTED=$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')
  echo "    [$((i*3))s] boot_completed=${BOOTED:-waiting...}"
  if [ "$BOOTED" = "1" ]; then
    echo ">>> Android is fully booted!"
    break
  fi
  if [ "$i" = "60" ]; then
    echo "ERROR: Emulator did not boot in 180s. Check /tmp/emulator.log"
    exit 1
  fi
done

# Extra buffer for package manager to fully initialize
sleep 3

echo ">>> Installing and launching app..."
cd "$(dirname "$0")/.."
npm run android
