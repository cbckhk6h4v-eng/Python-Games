#!/usr/bin/env bash
# Opens the built app on a running emulator, taps through it by its spoken labels and saves pictures in shots/.
set -uo pipefail
APP=io.github.cbckhk6h4veng.pythongames; mkdir -p shots; fail=0
shot() { adb exec-out screencap -p > "shots/$1.png"; }
dump() { for _ in 1 2 3 4 5; do adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml shots/ui.xml >/dev/null 2>&1 && return; sleep 2; done; }
# finds a control by the start of the label TalkBack would read, or by its kind, as in .EditText
spot() { dump; python3 - "$1" <<'P'
import html,re,sys
want=sys.argv[1]
for n in re.findall(r'<node [^>]*>',open('shots/ui.xml',encoding='utf8').read()):
    a={k:html.unescape(v) for k,v in re.findall(r'([\w-]+)="([^"]*)"',n)}
    if a.get('class','').endswith(want[1:]) if want[0]=='.' else any(a.get(k,'').startswith(want) for k in('text','content-desc','hint')):
        x,y,X,Y=map(int,re.findall(r'\d+',a['bounds']))
        if X>x and Y>y: print((x+X)//2,(y+Y)//2); break
P
}
sees() { local p=""; for _ in 1 2 3; do p=$(spot "$1"); [ -n "$p" ] && break; sleep 2; done; if [ -n "$p" ]; then echo "ok   $2"; else echo "FAIL $2 (looked for '$1')"; cp shots/ui.xml "shots/fail-$3.xml"; shot "fail-$3"; fail=1; fi; }
tap() { local p; p=$(spot "$1"); [ -n "$p" ] && adb shell input tap $p; sleep 2; }
front() { adb shell dumpsys activity activities | grep -E "ResumedActivity" | grep -q $APP; }
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell settings put secure show_ime_with_hard_keyboard 1 # emulators have a hardware keyboard, which hides the on-screen one
adb shell cmd uimode night no; adb shell am start -W -n $APP/.MainActivity; sleep 15
sees "Learn Python" "opens on Learn" 1; shot 1-learn
tap "Practice"; sees "Daily challenge" "Practice tab" 2; shot 2-practice
adb shell input keyevent 4; sleep 2; sees "Learn Python" "system Back returns to Learn" 3
tap "Start the first level"; sees "Run" "level opens" 4; shot 3-level
tap ".EditText"; sleep 3; shot 4-keyboard
if adb shell dumpsys input_method | grep -q "mInputShown=true"; then echo "ok   keyboard is open"; else echo "FAIL keyboard is open"; fail=1; fi
sees "Run" "Run stays above the keyboard" 5
adb shell input keyevent 4; sleep 2; sees "Run" "Back closes the keyboard and stays on the level" 6a; tap "More options"; sees "Start over" "menu opens" 6; shot 5-menu
adb shell input keyevent 4; sleep 2; sees "Run" "Back closes the menu first" 7
tap "Run"; sleep 5; shot 6-result
adb shell input keyevent 4; sleep 2; sees "Learn Python" "Back leaves the level" 8
adb shell input keyevent 4; sleep 2; if front; then echo "FAIL Back on Learn leaves the app"; fail=1; else echo "ok   Back on Learn leaves the app"; fi
adb shell cmd uimode night yes; adb shell am start -W -n $APP/.MainActivity; sleep 5; shot 7-dark
adb shell settings put system font_scale 1.5; adb shell am force-stop $APP; adb shell am start -W -n $APP/.MainActivity; sleep 12; shot 8-large-text
rm -f shots/ui.xml; exit $fail
