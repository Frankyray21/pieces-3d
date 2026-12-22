#!/bin/bash
# Atelier d'une famille : arbre de travail (images du manuel partagées), branche locale et serveur vite.
#   atelier.sh <famille> <port>
set -e
D=/home/claude/pieces-3d; W=/home/claude/wt/$1
if [ ! -d "$W" ]; then
  git -C $D worktree add -q --no-checkout -B "du311/$1" "$W" claude/project-thread-rgdtzm
  git -C "$W" sparse-checkout set --no-cone '/*' '!/public/' '!/video/' '!/simulateur-du/' '!/desktop/'
  git -C "$W" checkout -q
  ln -s $D/public "$W/public"; ln -s $D/node_modules "$W/node_modules"
fi
cd "$W"
if ! curl -so /dev/null "http://localhost:$2/"; then
  setsid nohup node --input-type=module -e "import { createServer } from 'vite'; const s = await createServer({ cacheDir: '/tmp/vite-$1', server: { host: 'localhost', port: $2, strictPort: true, fs: { strict: false } } }); await s.listen(); s.printUrls();" > "/tmp/vite-$1.log" 2>&1 &
  sleep 4
fi
curl -so /dev/null -w "$W port $2 : %{http_code}\n" "http://localhost:$2/"
