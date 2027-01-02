#!/bin/sh
# Every Hold the hive test, each scenario in its own process so they run at
# once. They share nothing: each has its own page, storage and random seed.
# To accept new numbers after a balance change: bun test tests -u
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp -d)
# the music has every instrument to make, which is seconds alone and too slow in the crowd below
CI=1 bun test tests/loops.test.ts tests/music.test.ts || exit 1
pids=""
i=0
for name in "aims and builds" "aims, builds nothing" "never touches the controls" "a colony is still there" "a save from before" "back" "the night" "changing tabs" "inside the hive at night" "from one hive" "labels" "the first wasps" "the aim" "a new thing" "the guide opens" "nothing in an old save" "one hive in the light" "the shed" "the mouse steers" "giving a hive up" "a hive is split" "looking inside a hive" "a first game goes" "when a hive falls" "leaving with the queen" "the family tree" "the poster" "the title goes" "the queen cell" "the evening" "an evening out" "no bee is towed" "the pollen basket" "each bee fills up" "a dance is earned" "but not for ever" "the harvest: a jar" "the harvest gets you" "a pure harvest" "a harvest at a hive" "3 seasons" "bee sight comes" "bee sight in a fight" "the start: the beekeeper" "an old save never" "the heat ball holds" "the heat ball lands"; do
  i=$((i + 1))
  CI=1 bun test tests --timeout 60000 -t "$name" >"$out/$i" 2>&1 &
  pids="$pids $!"
done
# the rules with no page to them, quick enough to share one
i=$((i + 1))
CI=1 bun test tests/course.test.ts tests/deeds.test.ts tests/evening.test.ts tests/family.test.ts tests/fate.test.ts tests/farm.test.ts tests/flight.test.ts tests/flora.test.ts tests/honey.test.ts tests/mix.test.ts tests/pace.test.ts tests/raids.test.ts tests/roll.test.ts tests/runs.test.ts tests/song.test.ts tests/winter.test.ts >"$out/$i" 2>&1 &
pids="$pids $!"
fail=0
i=0
for pid in $pids; do
  i=$((i + 1))
  if wait "$pid"; then grep -E '^\(pass\)|^ *[0-9]+ pass' "$out/$i"; else fail=1; cat "$out/$i"; fi
done
rm -r "$out"
exit $fail
