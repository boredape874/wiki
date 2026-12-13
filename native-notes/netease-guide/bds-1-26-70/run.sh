#!/bin/bash
# run.sh <tag> <packs: comma list of dir names under out/ e.g. ne or n19,chk> <level> <secs-after-cmds> [console commands...]
# deploys packs, writes world_behavior_packs.json, starts BDS with FIFO stdin, keeps idle protocol client, stops BDS.
TAG=$1; PACKS=$2; LEVEL=$3; SECS=$4; shift 4
P=/home/user/probe-ne; B=/home/user/bds
declare -A UU=( [ne]=cccccccc-0000-4000-8000-000000000001 [n19]=cccccccc-0000-4000-8000-000000000002 [chk]=cccccccc-0000-4000-8000-000000000003 )
rm -rf $B/development_behavior_packs/*
IDS=()
for p in ${PACKS//,/ }; do cp -r $P/out/$p $B/development_behavior_packs/$p; IDS+=(${UU[$p]}); done
sed -i "s/^level-name=.*/level-name=$LEVEL/" $B/server.properties
mkdir -p $B/worlds/$LEVEL
python3 -I - "${IDS[@]}" <<PY
import sys, json
json.dump([{"pack_id":u,"version":[1,0,0]} for u in sys.argv[1:]], open("$B/worlds/$LEVEL/world_behavior_packs.json","w"))
PY
LOG=$P/logs/full/$TAG.log; mkdir -p $P/logs/full
cd $B
for attempt in 1 2 3 4 5; do
  sleep 5
  rm -f stdin.fifo; mkfifo stdin.fifo; exec 3<>stdin.fifo
  LD_LIBRARY_PATH=. ./bedrock_server < stdin.fifo > "$LOG" 2>&1 &
  PID=$!
  OK=0
  for i in $(seq 1 40); do grep -q "Accepting clients\|Server started" "$LOG" && { OK=1; break; }; sleep 1; done
  [ $OK = 1 ] && break
  echo stop >&3; sleep 6; kill $PID 2>/dev/null; exec 3>&-; sleep 15
done
sleep 3
CPID=
if [ -z "$NOCLIENT" ]; then
  $P/client/probe -secs $((SECS + 30)) > $P/logs/full/${TAG}_client.log 2>&1 &
  CPID=$!
  sleep 8
fi
for c in "$@"; do echo "$c" >&3; sleep 2; done
sleep $SECS
[ -n "$CPID" ] && kill $CPID 2>/dev/null
echo stop >&3
for i in 1 2 3 4 5 6 7 8 9 10; do kill -0 $PID 2>/dev/null || break; sleep 1; done
kill $PID 2>/dev/null
exec 3>&-
grep -E 'ERROR|WARN|\[NE|\[Scripting|RECIPE|CRAFTINGDATA|SPAWNED' $LOG $P/logs/full/${TAG}_client.log 2>/dev/null | sed "s#^$P/logs/full/##" > $P/logs/$TAG.trim.log
echo "run $TAG finished: $(wc -l < $P/logs/$TAG.trim.log) trimmed lines"
