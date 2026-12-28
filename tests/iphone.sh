#!/usr/bin/env bash
# Builds the app for the iPhone simulator and saves pictures of several screens in shots/.
set -euo pipefail
APP=io.github.cbckhk6h4veng.pythongames; mkdir -p shots
xcodebuild -version
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build/ios CODE_SIGNING_ALLOWED=NO -quiet build
BUILT=$(ls -d build/ios/Build/Products/Debug-iphonesimulator/*.app | head -1)
xcrun simctl list devices available | grep -E "iPhone|iPad"
pick() { xcrun simctl list devices available | grep -E "$1" | head -1 | grep -oE '[0-9A-F-]{36}' || true; }
# opens one screen by address; the second line of script runs once Python is ready
visit() { # device picture address script
  rm -rf build/try.app; cp -R "$BUILT" build/try.app
  python3 - "$3" "${4:-}" <<'P'
import sys
f='build/try.app/public/index.html';s=open(f,encoding='utf8').read()
s=s.replace('<head>','<head><script>if(!location.hash)history.replaceState(null,"","#%s")</script>'%sys.argv[1],1).replace('</body>','<script>(function w(){py?setTimeout(()=>{%s},300):setTimeout(w,100)})()</script></body>'%sys.argv[2])
open(f,'w',encoding='utf8').write(s)
P
  xcrun simctl terminate "$1" $APP 2>/dev/null || true; xcrun simctl install "$1" build/try.app; xcrun simctl launch "$1" $APP; sleep 15; xcrun simctl io "$1" screenshot "shots/$2.png"
}
BIG=$(pick 'iPhone [0-9]+ Pro Max'); SMALL=$(pick 'iPhone (SE|[0-9]+e)'); [ -n "$BIG" ] || BIG=$(pick 'iPhone')
xcrun simctl bootstatus "$BIG" -b
visit "$BIG" 1-learn home; visit "$BIG" 2-practice practice; visit "$BIG" 3-level trail-6
visit "$BIG" 4-menu trail-1 'openMenu()'
# the real text in red over the coloured text: they must sit exactly on top of each other
visit "$BIG" 5-editor trail-6 'code.style.webkitTextFillColor="rgba(255,0,0,.6)";code.value="while fruit_left():\n    print(\"Each person pays\", round(total / people, 2))\n    forward()";paint()'
visit "$BIG" 6-solved trail-1 'code.value="forward()\nforward()\nforward()";changed();run()'
xcrun simctl ui "$BIG" appearance dark; visit "$BIG" 7-dark home; visit "$BIG" 8-dark-level bar-1
xcrun simctl ui "$BIG" appearance light; xcrun simctl ui "$BIG" content_size accessibility-large; visit "$BIG" 9-large-text trail-1
if [ -n "$SMALL" ] && [ "$SMALL" != "$BIG" ]; then xcrun simctl shutdown "$BIG"; xcrun simctl bootstatus "$SMALL" -b; visit "$SMALL" 10-small-level trail-6; visit "$SMALL" 11-small-practice practice; fi
