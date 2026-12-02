import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

// 058 makes 057's dealer lookups fast again at 500 rounds (the Nov 30 nightly volume reds). It may change how the
// round is found and nothing else: the same function, the same filters, the same grants.
const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');

/** One function's statement, from `create or replace` to its `revoke` line. */
function block(sql: string, name: string): string {
  const from = sql.indexOf(`create or replace function public.${name}(`);
  assert.ok(from >= 0, `${name} is defined`);
  const revoke = sql.indexOf(`revoke all on function public.${name}(`, from);
  assert.ok(revoke > from, `${name} has its revoke`);
  return sql.slice(from, sql.indexOf('\n', revoke) + 1);
}

const EXISTS_057 = [
  '     and exists (select 1 from public.scores s join public.rounds r on r.id = s.round_id',
  "                  where s.game_id = p_game_id and s.profile_id = gp.profile_id and s.score_type <> 'expense'",
  '                    and r.undone_at is null and r.round_number = p_round)',
].join('\n');
const EXISTS_058 = [
  '     and exists (select 1 from public.scores s',
  '                  where s.round_id = (select r.id from public.rounds r',
  '                                       where r.game_id = p_game_id and r.round_number = p_round and r.undone_at is null)',
  "                    and s.profile_id = gp.profile_id and s.score_type <> 'expense')",
].join('\n');

test('058: only round_players changes, and only in how the round is found', () => {
  const sql = read('supabase/migrations/058_dealer_speed.sql');
  const was = block(read('supabase/migrations/057_dealer_anticlockwise.sql'), 'round_players');
  const now = block(sql, 'round_players');
  assert.equal(sql.match(/create or replace function/g)?.length, 1, 'one function');
  assert.ok(was.includes(EXISTS_057), "057's lookup is the join through every score of the game");
  assert.equal(now, was.replace(EXISTS_057, EXISTS_058), 'signature, settings, seat filters, join-round rule and revoke are 057\u2019s; only the lookup differs');
  assert.ok(!/drop\s|delete\s+from|alter\s|create\s+(unique\s+)?index|grant\s/i.test(sql.replace(/^--.*$/gm, '')), 'nothing dropped, altered, indexed or granted');
  assert.match(sql, /Written, not applied to live or staging/);
});

test('058: the rollback is 057\u2019s body; the replay rolls 058 back before 057; pgTAP compares the two', () => {
  const rollback = read('supabase/rollback/rollback_058_dealer_speed.sql');
  assert.equal(block(rollback, 'round_players'), block(read('supabase/migrations/057_dealer_anticlockwise.sql'), 'round_players'));
  assert.equal(rollback.match(/create or replace function/g)?.length, 1, 'nothing else is put back');
  const hook = read('../ci/db/replay-rollbacks.sh');
  assert.ok(hook.includes('rollback_058_dealer_speed.sql') && hook.includes('058_dealer_speed'), 'the replay hook knows 058');
  assert.ok(hook.indexOf('rollback_058_dealer_speed.sql') < hook.indexOf('rollback_057_dealer_anticlockwise.sql'), '058 is rolled back first');
  assert.ok(hook.indexOf('FORWARD 057_dealer_anticlockwise') < hook.indexOf('FORWARD 058_dealer_speed'), '057 is re-applied before 058');
  const pgtap = read('supabase/tests/47_dealer_speed_058.sql');
  assert.ok(pgtap.includes('select plan(') && pgtap.includes(EXISTS_057), 'the pgTAP file keeps 057\u2019s lookup to compare against');
});
