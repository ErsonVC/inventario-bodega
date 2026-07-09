#!/bin/bash
cd /home/z/my-project
while true; do
  if ! ss -tlnp | grep -q ':3000 '; then
    # Build if needed
    if [ ! -f .next/standalone/server.js ]; then
      npx next build 2>&1 | tail -3
      cp -r .next/static .next/standalone/.next/ 2>/dev/null
      cp -r public .next/standalone/ 2>/dev/null
    fi
    cd .next/standalone && PORT=3000 node server.js >> /home/z/my-project/dev.log 2>&1
    echo "$(date): Server exited, restarting..." >> /home/z/my-project/dev.log
    sleep 1
  fi
  sleep 2
done
