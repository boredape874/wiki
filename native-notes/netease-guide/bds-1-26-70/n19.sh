#!/bin/bash
# N19: 3 launches on a fresh world w2: (1) packs n19+chk place blocks, (2) chk only (+neighbour block update), (3) n19+chk again
P=/home/user/probe-ne; B=/home/user/bds
cd $P && python3 -I gen.py out >/dev/null
sed -i 's/^level-name=.*/level-name=w2/' $B/server.properties
rm -rf $B/worlds/w2; (cd $B && echo stop | LD_LIBRARY_PATH=. timeout 60 ./bedrock_server > $P/logs/first2.log 2>&1)
python3 -I $P/src/nbt_enable_beta.py $B/worlds/w2/level.dat >/dev/null
$P/run.sh n19_run1 n19,chk w2 25
$P/run.sh n19_run2 chk w2 25
$P/run.sh n19_run3 n19,chk w2 25
