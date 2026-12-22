#!/bin/bash
# Atelier d'une famille : arbre de travail, branche locale et serveur vite. atelier.sh <famille> <port>
set -e
D=/home/claude/pieces-3d; W=/home/claude/wt/$1
[ -d "$W" ] || git -C $D worktree add -q -B "du311/$1" "$W" HEAD
[ -e "$W/node_modules" ] || ln -s $D/node_modules "$W/node_modules"
cd "$W"
curl -so /dev/null "http://localhost:$2/" || (setsid nohup npx vite --port "$2" --strictPort --cacheDir "/tmp/vite-$1" > "/tmp/vite-$1.log" 2>&1 &)
echo "$W port $2"
