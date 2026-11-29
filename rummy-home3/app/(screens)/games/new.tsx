import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, KeyboardAvoidingView, LayoutAnimation, Platform, StyleSheet, UIManager, View } from 'react-native';
import { Dialog, Portal, SegmentedButtons, Text } from 'react-native-paper';
import { SearchField } from '@/components/ui/SearchField';
import { Button } from '@/components/ui/AppButton';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Player } from '@/types/player';
import { Game } from '@/types/game';
import { gamesService } from '@/services/games';
import { authService } from '@/services/auth';
import { playerIdentityService } from '@/services/playerIdentity';
import { playersService } from '@/services/players';
import { UserDefaults, userSettingsService } from '@/services/userSettings';
import { isSupabaseConfigured } from '@/services/supabase';
import { storage } from '@/utils/storage';
import { formatSupabaseError } from '@/utils/supabaseErrors';
import { isNotReadyMessage } from '@/utils/notReady';
import { matchesMyPlayer } from '@/utils/playerSearch';
import { mergeSearchResults, MY_PLAYERS_SEARCH_DEBOUNCE_MS } from '@/utils/myPlayersList';
import { takePlayersToCheck } from '@/utils/pendingPlayer';
import { DEFAULT_POINTS_RULES, DEFAULT_POOL_RULES, GameKind, gameTypeForKind, PointsRules } from '@/utils/gameSettings';
import { Candidate, CandidateSort, newGameGrid, newGameSeats, orderCandidates, PICKER_PREFETCH, pinOrganiser } from '@/utils/playerIdentity';
import { DraftPick, newGameDraft } from '@/utils/newGameDraft';
import { seatRemovalProblem } from '@/utils/seatRemoval';
import { SelectedPlayersStrip } from '@/components/players/SelectedPlayersStrip';
import { PlayerPickerRow } from '@/components/players/PlayerPickerRow';
import { FixInitialsScreen } from '@/components/players/FixInitialsScreen';
import { ConflictChoices } from '@/components/players/InitialsConflictList';
import { findInitialsConflicts, InitialsConflict, InitialsRow, resolveInitials, seatLabels } from '@/utils/initials';
import { MAX_SEATED_PLAYERS, SEATED_PLAYER_LIMIT } from '@/constants/limits';
import { Screen } from '@/components/ui/Screen';
import { BottomBar } from '@/components/ui/BottomBar';
import { LoadingRows } from '@/components/ui/LoadingRows';
import { HelpButton } from '@/components/ui/HelpButton';
import { InfoTip } from '@/components/ui/InfoTip';
import { GameTypeStep } from '@/components/game/GameTypeStep';
import { CoAdminStep, coAdminCandidates } from '@/components/game/CoAdminNudge';
import { OrderStep } from '@/components/game/OrderStep';
import { displayOrder, OrderDraft, startOrder } from '@/utils/seating';
import { emailsService } from '@/services/emails';
import { radius, spacing, useAppTheme } from '@/constants/theme';
import { ADD_NEW_PLAYERS, ADD_PLAYERS_TITLE, addedNowLine, FIND_IN_DATABASE, FROM_DATABASE_ACCESSIBILITY, joinSeatNotice, nextLabel, pickerWhileTyping, returnButtonLabel, totalLabel } from '@/utils/addPlayers';
import { useKeyboardUp } from '@/hooks/useKeyboardUp';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { playedRounds } from '@/utils/editRound';
import { joinOrder, rotationFor } from '@/utils/dealerRotation';
import { isPoolGame, playersOut } from '@/utils/pool';

type Pick = DraftPick;

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/** Diameter of the Playing count badge: room for "15" on one line. */
const PLAYING_BADGE = 68;

/** Slide the list shut and the strip open together; a no-op on web, where the chip/row entry animations still run. */
const animateMove = () => LayoutAnimation.configureNext(LayoutAnimation.create(260, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));

/** The halo breathes this many times after a seat changes, then rests (it used to loop for ever). */
const HALO_BREATHS = 3;

/**
 * "Playing · N". The number sits in a big yellow badge with a soft green halo that breathes a few
 * times whenever N changes, and the badge pops. The halo runs on the native thread and is not an
 * accessibility element: an endless JS-driven loop here kept the screen "busy", so every Maestro tap
 * on New game waited 60–100 s for the UI to settle (smoke/19 ran 10 min; the nightly Pixel 7 Pro
 * failures #88 / #103 / #106 are timeouts on this screen), and a phone kept redrawing while it sat idle.
 */
function PlayingCount({ count, hint }: { count: number; hint: string }) {
  const { colors } = useAppTheme();
  const pop = useRef(new Animated.Value(0)).current;
  const halo = useRef(new Animated.Value(0)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    pop.setValue(0);
    Animated.sequence([
      Animated.timing(pop, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(pop, { toValue: 0, duration: 460, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
    ]).start();
  }, [count, pop]);

  useEffect(() => {
    if (count === 0) { halo.stopAnimation(); halo.setValue(0); return; }
    const breaths = Animated.loop(Animated.sequence([
      Animated.timing(halo, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(halo, { toValue: 0, duration: 1100, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]), { iterations: HALO_BREATHS });
    breaths.start();
    return () => breaths.stop();
  }, [count, halo]);

  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] });
  const fill = pop.interpolate({ inputRange: [0, 1], outputRange: [colors.secondaryContainer, colors.positiveContainer] });
  const haloScale = halo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] });
  const haloOpacity = halo.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.05] });
  const seated = count > 0;

  return (
    <View style={styles.playingRow} accessibilityLiveRegion="polite" accessibilityLabel={`Playing, ${count} ${count === 1 ? 'player' : 'players'}`}>
      <Text variant="titleLarge" style={{ color: colors.onSurface, fontWeight: '800' }}>Playing</Text>
      <View style={styles.countWrap}>
        {seated ? <Animated.View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.countHalo, { backgroundColor: colors.primary, opacity: haloOpacity, transform: [{ scale: haloScale }] }]} /> : null}
        <Animated.View style={[styles.countBubble, { backgroundColor: seated ? fill : colors.surfaceVariant, borderColor: seated ? colors.primary : colors.outlineVariant, transform: [{ scale }] }]}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.countText, { color: seated ? colors.onSecondaryContainer : colors.onSurfaceVariant }]}>{count}</Text>
        </Animated.View>
      </View>
      <Text variant="bodyMedium" style={[styles.flex, { color: colors.onSurfaceVariant }]}>{hint}</Text>
      <InfoTip title="Playing" text={PLAYING_TIP} topic="new-game" anchor="picking-players" testID="new-game-playing-tip" />
    </View>
  );
}

/** Mini helps (PR 11) on the New game picker. */
export const PLAYING_TIP = ['Tap players below to seat them. Tap yourself if you are playing — you can run a game without sitting in it.', 'Tap a face (or its ×) under Playing to send someone back. The order here is the order to start with; the next step, **Order of players**, lets you change it.'];
export const LIST_TIP = ['**Frequent** (flame): you first, then recent partners, then most games together. **A–Z**: alphabetical.', 'Search finds anyone in My players. **Add by initials** and **Find in database** add someone who is not in the list yet.'];

/**
 * Add mode (PR 7): a big yellow "N / TOTAL" circle — seated players only (D7.1), the number
 * the scorecard's players chip shows — beside "Playing in this game" and "Added now: N".
 */
function TotalCircle({ total, added }: { total: number; added: number }) {
  const { colors } = useAppTheme();
  const label = totalLabel(total);
  return (
    <View style={styles.totalRow} accessibilityLiveRegion="polite">
      <View style={[styles.totalCircle, { backgroundColor: colors.leaderContainer, borderColor: colors.leader }]} accessibilityLabel={label.spoken} accessible>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.totalNumber, { color: colors.onLeaderContainer }]}>{label.number}</Text>
        <Text style={[styles.totalCaption, { color: colors.onLeaderContainer }]}>{label.caption}</Text>
      </View>
      <View style={styles.flex}>
        <Text variant="titleLarge" style={{ color: colors.onSurface, fontWeight: '800' }}>Playing in this game</Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }} testID="added-now">{addedNowLine(added)}</Text>
      </View>
    </View>
  );
}

/**
 * New game, and — with `?gameId=` — "Add players to this game": the same picker in
 * add mode, where the seats already in the game sit in the strip, newly picked
 * people are staged until Return to game, and × on a saved seat removes them
 * only while every one of their round scores is 0.
 */
export default function NewGame() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ gameId?: string }>();
  const gameId = typeof params.gameId === 'string' && params.gameId ? params.gameId : null;
  const addMode = Boolean(gameId);

  const [me, setMe] = useState<Player | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [saved, setSaved] = useState<Pick[]>([]);
  /** Add mode: the column letters the game already shows, by seat id. */
  const [savedLabels, setSavedLabels] = useState<Record<string, string>>({});
  /** The organiser's My players, for each player's stored initials and when they were added. */
  const [myPlayers, setMyPlayers] = useState<Player[]>([]);
  const [fix, setFix] = useState<{ conflicts: InitialsConflict[]; rows: InitialsRow[]; mode: 'start' | 'return' } | null>(null);
  const [choices, setChoices] = useState<ConflictChoices>({});
  const [fixError, setFixError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  /** 030: people beyond the recent-first page who match what is typed, from the server. */
  const [found, setFound] = useState<Candidate[] | null>(null);
  const [staged, setStaged] = useState<Pick[]>([]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<CandidateSort>('frequent');
  const [rules, setRules] = useState<PointsRules>(DEFAULT_POINTS_RULES);
  /** The user's saved defaults for both kinds; the Game type step prefills from them (D1). */
  const [defaults, setDefaults] = useState<UserDefaults>({ startsAs: 'points', points: DEFAULT_POINTS_RULES, pool: DEFAULT_POOL_RULES });
  /**
   * New game is a run of steps (D1, PR 24): pick players (Next), the game type and its settings (Next),
   * the Order of players (Next — or Start game when no co-admin can be picked), then the co-admin (Start game).
   */
  const [step, setStep] = useState<'players' | 'type' | 'order' | 'coadmin'>('players');
  /** Column letters resolved on Next (Fix initials runs there), used by Start. */
  const [typeLabels, setTypeLabels] = useState<Map<string, string> | null>(null);
  const [creating, setCreating] = useState(false);
  /** PR 24: the Order of players being built on step 3 (nobody numbered to begin with). */
  const [order, setOrder] = useState<OrderDraft>(() => startOrder([]));
  const [removing, setRemoving] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // 12o (option A): with the keyboard up the page shrinks above it (edge-to-edge SDK 54 no longer resizes the
  // window), the chips take one row and Next rides on the keyboard alone, as Add by initials does (D112).
  const keyboardUp = useKeyboardUp();
  const typing = pickerWhileTyping(keyboardUp);
  const rootRef = useRef<View>(null);
  const [topY, setTopY] = useState(0);
  // Edge-to-edge Android: the keyboard's reported top leaves out the navigation bar under it, so without it the view
  // shrinks that much too little and Next sits behind the keys (Pixel 6 CI, Nov 27).
  const { bottom: navInset } = useSafeAreaInsets();
  const keyboardOffset = Platform.OS === 'android' ? topY + navInset : topY;

  const loadGame = useCallback(async (id: string) => {
    const [current, seats] = await Promise.all([gamesService.getGame(id), gamesService.listGamePlayers(id)]);
    if (!current) throw new Error('This game is not available.');
    setGame(current);
    const playing = seats.filter((seat) => seat.seatRole !== 'spectator' && seat.seated !== false && seat.id !== 'EX');
    setSaved(playing.map((seat) => ({ id: seat.id, name: seat.name, playerCode: seat.playerCode })));
    setSavedLabels(Object.fromEntries(seatLabels(playing)));
  }, []);

  const load = useCallback(async () => {
    setError(null);
    try {
      const userId = isSupabaseConfigured ? await authService.getCurrentUserId() : await storage.getCurrentPlayer();
      const current = await authService.getCurrentPlayer();
      setMe(current);
      if (!userId || !current) {
        setError(addMode ? 'You must be signed in to add players.' : 'You must be signed in to create a game.');
        return;
      }
      const [list, saved, , mine] = await Promise.all([
        playerIdentityService.listCandidates(current.id),
        userSettingsService.getAll(current.id),
        gameId ? loadGame(gameId) : Promise.resolve(),
        playersService.listMyPlayers(current.id).catch(() => [] as Player[]),
      ]);
      setCandidates(list);
      setDefaults(saved);
      // Only before the type step: coming back from Settings must not undo edits made for this game.
      // PR 14: "Start a new game instead" arrives with the rules (and the new multiplier) already chosen.
      const prefill = newGameDraft.takeRules();
      setRules((current) => prefill ?? (step === 'type' ? current : saved.startsAs === 'pool' ? saved.pool : saved.points));
      setMyPlayers(mine);
      // Seats edited on the screens above us (Add New Players, Add player from database) come back through the draft.
      const pending = takePlayersToCheck();
      let next = newGameDraft.get();
      for (const row of pending) {
        if (next.some((p) => p.id === row.id)) continue;
        if (next.length >= MAX_SEATED_PLAYERS) break;
        const found = list.find((c) => c.id === row.id);
        next = [...next, found ? { id: found.id, name: found.name, playerCode: found.playerCode } : row];
      }
      newGameDraft.set(next);
      setStaged(next);
    } catch (err) {
      setError(formatSupabaseError(err));
    } finally {
      setLoading(false);
    }
  }, [addMode, gameId, loadGame]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Leaving without starting (or returning) forgets the draft.
  useEffect(() => () => newGameDraft.clear(), []);

  // The hardware back on a later step returns to the step before, not out of New game.
  useEffect(() => {
    if (step === 'players') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep(step === 'coadmin' ? 'order' : step === 'order' ? 'type' : 'players');
      return true;
    });
    return () => sub.remove();
  }, [step]);

  // The picker holds the recent-first page (100). Typing asks the server for anyone else in My players who matches.
  useEffect(() => {
    const trimmed = query.trim();
    if (!me || !trimmed) { setFound(null); return; }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const rows = await playersService.searchMyPlayers(me.id, trimmed);
        if (!cancelled) setFound(rows.map((row) => ({ id: row.id, name: row.name, playerCode: row.playerCode, status: row.status, totalGames: row.gamesTogether ?? 0, lastPlayedAt: null })));
      } catch {
        if (!cancelled) setFound(null);
      }
    }, MY_PLAYERS_SEARCH_DEBOUNCE_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query, me]);

  const savedIds = useMemo(() => new Set(saved.map((p) => p.id)), [saved]);
  const selected = useMemo(() => [...saved, ...staged.filter((p) => !savedIds.has(p.id))], [saved, staged, savedIds]);
  const selectedIds = selected.map((p) => p.id);
  const seatedCount = selected.length;
  const atCap = seatedCount >= MAX_SEATED_PLAYERS;
  // 054 (D70): once rounds exist, say where the newcomers will sit before they are seated.
  const seatNotice = useMemo(() => {
    if (!game) return null;
    const names = new Map(selected.map((p) => [p.id, p.name]));
    const table = {
      ...rotationFor(game, isPoolGame(game) ? new Set(playersOut(game)) : null),
      players: game.players.filter((id) => savedIds.has(id)),
    };
    return joinSeatNotice(table, playedRounds(game.scores), staged.filter((p) => !savedIds.has(p.id)), (id) => names.get(id) ?? '?');
  }, [game, selected, staged, savedIds]);

  const meCandidate = useMemo<Candidate | null>(() => (me
    ? { id: me.id, name: me.name, playerCode: me.playerCode, status: 'registered', totalGames: 0, lastPlayedAt: null }
    : null), [me]);

  const list = useMemo(() => {
    const others = meCandidate ? candidates.filter((c) => c.id !== meCandidate.id) : candidates;
    const pool = query.trim()
      ? mergeSearchResults(others.filter((c) => matchesMyPlayer({ name: c.name, playerCode: c.playerCode }, query)), found?.filter((c) => c.id !== meCandidate?.id) ?? null)
      : others;
    // The whole remaining list (not a ten-row page): the organiser scrolls and searches instead of picking to reveal more.
    const grid = newGameGrid(orderCandidates(pool, sort), selectedIds, PICKER_PREFETCH);
    // The organiser always has a row (first) until seated: they are not in the server's stats, so no sort or page may hide them.
    const meMatches = !meCandidate || matchesMyPlayer({ name: meCandidate.name, playerCode: meCandidate.playerCode }, query);
    // Mid-game, an organiser who is in the game as a non-playing admin or viewer cannot be seated from here (parked: P3).
    const meWatching = Boolean(addMode && game && me && (game.spectators?.includes(me.id) || game.unseatedAdminIds?.includes(me.id)));
    return pinOrganiser(grid, meWatching ? null : meCandidate, selectedIds, meMatches);
  }, [candidates, found, selectedIds, meCandidate, query, sort, addMode, game, me]);

  const pick = (c: Pick) => {
    if (atCap) return;
    animateMove();
    newGameDraft.add({ id: c.id, name: c.name, playerCode: c.playerCode });
    setStaged(newGameDraft.get());
    setQuery('');
  };

  const unpick = async (id: string) => {
    if (!savedIds.has(id)) {
      animateMove();
      newGameDraft.remove(id);
      setStaged(newGameDraft.get());
      return;
    }
    if (!game) return;
    // A saved seat: only while every round score is 0 (checked per round, never the total).
    const problem = seatRemovalProblem(game.scores[id]);
    if (problem) { setBlocked(problem); return; }
    setRemoving(id);
    try {
      await gamesService.removeSeatIfNoScores(game.id, id);
      animateMove();
      await loadGame(game.id);
    } catch (err) {
      setBlocked(formatSupabaseError(err));
    } finally {
      setRemoving(null);
    }
  };

  /**
   * The seats as initials rows: a seat already in the game keeps its column letters, a
   * new one brings the organiser's stored initials for that player (and when they were
   * added, so the earlier player keeps the short form). The organiser is never in their
   * own My players: their letters are the profile initials (040, PR 10b) when set, else
   * derived from their name.
   */
  const initialsRows = (): InitialsRow[] => {
    const mine = new Map(myPlayers.map((player) => [player.id, player]));
    return selected.map((pickRow, index) => {
      const known = mine.get(pickRow.id);
      const seatLabel = savedLabels[pickRow.id];
      const own = me && pickRow.id === me.id ? me.initials ?? null : null;
      return {
        id: pickRow.id,
        name: pickRow.name,
        initials: seatLabel ?? known?.initials ?? own,
        // Saved seats sort first so the game's existing columns never change.
        addedAt: seatLabel ? `0:${String(index).padStart(4, '0')}` : known?.addedAt ? `1:${known.addedAt}` : `2:${String(index).padStart(4, '0')}`,
      };
    });
  };

  /** The last step: the game, with the seats in the Order of players and the co-admin (if any). */
  const createGame = async (labels: Map<string, string>, coAdminId: string | null, chosen: PointsRules = rules) => {
    if (!me) return;
    const playerIds = newGameSeats(displayOrder(order));
    setCreating(true);
    try {
      const created = await gamesService.createGame({
        playerIds,
        gameType: gameTypeForKind(chosen.gameKind),
        createdBy: me.id,
        rules: chosen,
        labels: Object.fromEntries(labels),
      });
      if (coAdminId) await gamesService.setSeatRole(created.id, coAdminId, 'game_admin').catch(() => {});
      // Best effort: the game exists either way; a failed email never blocks scoring.
      emailsService.gameStarted(created.id).catch(() => {});
      newGameDraft.clear();
      setFix(null);
      router.replace(`/(screens)/games/${created.id}`);
    } catch (err) {
      setError(formatSupabaseError(err));
      setFix(null);
    } finally {
      setCreating(false);
    }
  };

  /** Registered seated players other than the organiser, for the co-admin nudge. */
  const coAdminPicks = useMemo(() => {
    const byId = new Map(candidates.map((c) => [c.id, c]));
    return coAdminCandidates(selected.map((p) => ({ ...p, status: byId.get(p.id)?.status ?? null })), me?.id);
  }, [candidates, selected, me?.id]);

  /** Next (step 1 done): the letters are settled; the Game type step follows. */
  const createWithLabels = async (labels: Map<string, string>) => {
    setFix(null);
    setTypeLabels(labels);
    setError(null);
    setStep('type');
  };

  /** Next (step 2 done): the rules are settled; the Order of players follows, nobody numbered yet. */
  const rulesNext = (chosen: PointsRules) => {
    if (!typeLabels) return;
    setRules(chosen);
    setError(null);
    setOrder(startOrder(newGameSeats(selectedIds)));
    setStep('order');
  };

  /** Next / Start (step 3 done): the co-admin step when someone can be picked, otherwise the game. */
  const orderNext = async () => {
    if (!typeLabels) return;
    if (coAdminPicks.length) { setStep('coadmin'); return; }
    await createGame(typeLabels, null, rules);
  };

  const startGame = async () => {
    if (!me) return;
    const playerIds = newGameSeats(selectedIds);
    if (playerIds.length < 2) return;
    if (playerIds.length > MAX_SEATED_PLAYERS) { setError(SEATED_PLAYER_LIMIT); return; }
    const rows = initialsRows();
    const conflicts = findInitialsConflicts(rows, me.id);
    if (conflicts.length) {
      setChoices({});
      setFixError(null);
      setFix({ conflicts, rows, mode: 'start' });
      return;
    }
    await createWithLabels(resolveInitials(rows, [], {}));
  };

  /** Add mode: seat every staged pick (zeros for rounds already played), then go back to the game. */
  const seatWithLabels = async (labels: Map<string, string>) => {
    if (!game) return;
    setCreating(true);
    try {
      for (const pickRow of joinOrder(staged.filter((p) => !savedIds.has(p.id)), playedRounds(game.scores))) {
        await gamesService.addSeatedPlayer(game.id, pickRow.id, labels.get(pickRow.id));
      }
      newGameDraft.clear();
      setFix(null);
      // Straight back to the scorecard: the Players/Admins page this was opened from is dismissed too.
      router.dismissTo(`/(screens)/games/${game.id}`);
    } catch (err) {
      setError(formatSupabaseError(err));
      setFix(null);
      // Whatever was seated before the failure is now saved; refresh so the strip tells the truth.
      await loadGame(game.id).catch(() => {});
    } finally {
      setCreating(false);
    }
  };

  const returnToGame = async () => {
    if (!game) return;
    const rows = initialsRows();
    // Existing columns keep their letters; only the players being added can change.
    const conflicts = findInitialsConflicts(rows);
    if (conflicts.length && staged.some((p) => !savedIds.has(p.id))) {
      setChoices({});
      setFixError(null);
      setFix({ conflicts, rows, mode: 'return' });
      return;
    }
    await seatWithLabels(resolveInitials(rows, [], {}));
  };

  /** Fix initials: "Not now" uses the picked letters for this game only; "Apply" also saves them to My players. */
  const finishFix = async (save: boolean) => {
    if (!fix || !me) return;
    const labels = resolveInitials(fix.rows, fix.conflicts, choices);
    if (save) {
      setCreating(true);
      setFixError(null);
      try {
        for (const conflict of fix.conflicts) {
          for (const { row } of conflict.others) {
            const label = labels.get(row.id);
            if (label && row.id !== me.id && myPlayers.some((player) => player.id === row.id)) {
              await playersService.setInitials(me.id, row.id, label);
            }
          }
        }
      } catch (err) {
        setFixError(err instanceof Error ? err.message : formatSupabaseError(err));
        setCreating(false);
        return;
      }
      setCreating(false);
    }
    if (fix.mode === 'start') await createWithLabels(labels);
    else await seatWithLabels(labels);
  };

  if (fix) {
    const labels = resolveInitials(fix.rows, fix.conflicts, choices);
    const taken = new Map([...labels].map(([id, label]) => [label, fix.rows.find((row) => row.id === id)?.name ?? '']));
    return (
      <>
        <Stack.Screen options={{ title: 'Fix initials', headerRight: () => <HelpButton topic="new-game" anchor="initials-clash" /> }} />
        <FixInitialsScreen
          conflicts={fix.conflicts}
          choices={choices}
          onChoose={(playerId, initials) => setChoices((current) => ({ ...current, [playerId]: initials }))}
          taken={taken}
          youId={me?.id}
          busy={creating}
          error={fixError}
          applyLabel={fix.mode === 'start' ? 'Apply and start' : 'Apply and return'}
          onNotNow={() => finishFix(false)}
          onApply={() => finishFix(true)}
        />
      </>
    );
  }

  if (step === 'type' && typeLabels) {
    return (
      <>
        <Stack.Screen options={{ title: 'Game type', headerRight: () => <HelpButton topic="game-type" /> }} />
        <GameTypeStep
          kind={rules.gameKind}
          rules={rules}
          defaultsFor={(kind: GameKind) => (kind === 'pool' ? defaults.pool : defaults.points)}
          picks={selected.map((p) => ({ id: p.id, name: p.name, label: typeLabels.get(p.id) }))}
          onKindChange={(_kind, next) => setRules(next)}
          onBack={() => setStep('players')}
          onNext={rulesNext}
          creating={creating}
          error={error}
        />
      </>
    );
  }

  if (step === 'order' && typeLabels) {
    const byId = new Map(candidates.map((c) => [c.id, c]));
    return (
      <>
        <Stack.Screen options={{ title: 'Order of players', headerRight: () => <HelpButton topic="new-game" anchor="order-of-players" /> }} />
        <OrderStep
          players={selected.map((p) => ({ id: p.id, name: p.name, label: typeLabels.get(p.id) ?? '', playerCode: p.playerCode ?? byId.get(p.id)?.playerCode ?? null }))}
          draft={order}
          onChange={setOrder}
          meId={me?.id ?? null}
          onBack={() => setStep('type')}
          onNext={orderNext}
          nextIsStart={coAdminPicks.length === 0}
          creating={creating}
          error={error}
        />
      </>
    );
  }

  if (step === 'coadmin' && typeLabels) {
    return (
      <>
        <Stack.Screen options={{ title: 'Co-admin', headerRight: () => <HelpButton topic="new-game" anchor="co-admin-and-start" /> }} />
        <CoAdminStep
          candidates={coAdminPicks}
          playerCount={selected.length}
          busy={creating}
          error={error}
          onBack={() => setStep('order')}
          onStart={(coAdminId) => createGame(typeLabels, coAdminId)}
        />
      </>
    );
  }

  const newCount = staged.filter((p) => !savedIds.has(p.id)).length;
  const hint = seatedCount === 0 ? 'Nobody yet — tap players below.' : seatedCount === 1 ? 'player · pick one more to start' : 'players';

  const tiles = (
    <View style={styles.addRow}>
      <Button mode="outlined" icon="account-plus-outline" style={styles.flex} contentStyle={styles.toolContent} labelStyle={styles.toolLabel}
        onPress={() => router.push({ pathname: '/(screens)/players/add', params: { from: 'new-game' } })} accessibilityLabel={ADD_NEW_PLAYERS}>
        {ADD_NEW_PLAYERS}
      </Button>
      <Button mode="outlined" icon="database-search" style={styles.flex} contentStyle={styles.toolContent} labelStyle={styles.toolLabel}
        onPress={() => router.push({ pathname: '/(screens)/players/new', params: { from: 'new-game', seated: selectedIds.join(',') } })} accessibilityLabel={FROM_DATABASE_ACCESSIBILITY}>
        {FIND_IN_DATABASE}
      </Button>
    </View>
  );
  const returnButton = (
    <Button mode="contained" onPress={returnToGame} loading={creating} disabled={creating || Boolean(removing)} icon="arrow-left" contentStyle={styles.startContent} labelStyle={styles.startLabel} accessibilityLabel="Return to game">
      {returnButtonLabel()}
    </Button>
  );

  return (
    <View
      ref={rootRef}
      onLayout={() => rootRef.current?.measureInWindow((_x, y) => setTopY(y))}
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      <Stack.Screen
        options={{
          title: addMode ? ADD_PLAYERS_TITLE : 'New game',
          headerRight: () => (
            <View style={styles.headerActions}>
              <HelpButton topic="new-game" anchor={addMode ? 'adding-mid-game' : undefined} />
            </View>
          ),
        }}
      />

      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={keyboardOffset}>
        <Screen contentStyle={styles.content} safeBottom={false}>
          {addMode ? <TotalCircle total={seatedCount} added={newCount} /> : <PlayingCount count={seatedCount} hint={hint} />}
          <SelectedPlayersStrip picks={selected} meId={me?.id} onRemove={unpick} onReturn={unpick} savedIds={addMode ? savedIds : undefined} busyId={removing} oneRow={typing.stripOneRow} />
          {atCap ? <Text style={{ color: colors.error }}>{SEATED_PLAYER_LIMIT}</Text> : null}
          {/* Add mode: Return to game and the two ways in sit right under the strip (PR 7 mockup); New game keeps them in the bottom bar. */}
          {addMode && seatNotice ? (
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }} accessibilityLiveRegion="polite" testID="join-seat-notice">{seatNotice}</Text>
          ) : null}
          {addMode ? returnButton : null}
          {addMode ? tiles : null}

          <View style={styles.searchRow}>
            <SearchField value={query} onChangeText={setQuery} style={[styles.search, styles.flex]} testID="picker-search" />
            <SegmentedButtons
              value={sort}
              onValueChange={(value) => setSort(value as CandidateSort)}
              density="small"
              style={styles.sortControl}
              buttons={[
                { value: 'frequent', icon: 'fire', accessibilityLabel: 'Sort by Frequent', style: styles.sortButton },
                { value: 'name', icon: 'sort-alphabetical-ascending', accessibilityLabel: 'Sort alphabetically', style: styles.sortButton },
              ]}
            />
            <InfoTip title="The list" text={LIST_TIP} topic="new-game" anchor="picking-players" testID="new-game-list-tip" />
          </View>
          {error ? <Text style={{ color: isNotReadyMessage(error) ? colors.onSurfaceVariant : colors.error }}>{error}</Text> : null}
          {loading && candidates.length === 0 ? <LoadingRows /> : null}

          <View style={styles.list} accessibilityLabel="Players to add">
            {list.map((c, index) => (
              <PlayerPickerRow key={c.id} candidate={c} index={index} disabled={atCap} isMe={c.id === me?.id} onPress={() => pick(c)} />
            ))}
          </View>
          {!loading && list.length === 0 ? (
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {query ? 'No one in My players matches. Try Add player from database.' : 'No more players in My players. Add players below.'}
            </Text>
          ) : null}
        </Screen>

        {addMode ? null : (
          <BottomBar style={styles.bottom} insetBottom={!keyboardUp}>
            {typing.barTiles ? tiles : null}
            <Button mode="contained" onPress={startGame} loading={creating} disabled={seatedCount < 2 || creating} icon="arrow-right" contentStyle={[styles.startContent, styles.nextContent]} labelStyle={styles.startLabel} accessibilityLabel="Next: game type" testID="new-game-next">
              {nextLabel(seatedCount)}
            </Button>
          </BottomBar>
        )}
      </KeyboardAvoidingView>

      <Portal>
        <Dialog visible={Boolean(blocked)} onDismiss={() => setBlocked(null)} style={[styles.dialog, { backgroundColor: colors.surface }]}>
          <Dialog.Icon icon="account-cancel-outline" />
          <Dialog.Title>Can’t remove this player</Dialog.Title>
          <Dialog.Content><Text variant="bodyMedium">{blocked}</Text></Dialog.Content>
          <Dialog.Actions><Button mode="contained" onPress={() => setBlocked(null)}>OK</Button></Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingBottom: spacing.md, gap: spacing.sm },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  playingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 60 },
  // Wide enough for two digits on one line ("11" used to wrap) at the same type size.
  countWrap: { width: PLAYING_BADGE + 4, height: PLAYING_BADGE + 4, alignItems: 'center', justifyContent: 'center' },
  countHalo: { position: 'absolute', width: PLAYING_BADGE, height: PLAYING_BADGE, borderRadius: PLAYING_BADGE / 2 },
  countBubble: { width: PLAYING_BADGE, height: PLAYING_BADGE, paddingHorizontal: 6, borderRadius: PLAYING_BADGE / 2, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 30, fontWeight: '900', lineHeight: 36, textAlign: 'center', minWidth: 44 },
  totalRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 60 },
  totalCircle: { width: 92, height: 92, borderRadius: radius.full, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  totalNumber: { fontSize: 34, fontWeight: '900', lineHeight: 38, textAlign: 'center', minWidth: 44 },
  totalCaption: { fontSize: 12, fontWeight: '800', letterSpacing: 1, lineHeight: 14 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  search: { marginVertical: 2 },
  sortControl: { width: 104 },
  sortButton: { minWidth: 0 },
  list: { gap: 6 },
  bottom: { flexDirection: 'column', alignItems: 'stretch', gap: spacing.sm },
  addRow: { flexDirection: 'row', gap: spacing.sm },
  toolContent: { minHeight: 44 },
  toolLabel: { fontSize: 14 },
  startContent: { minHeight: 52 },
  nextContent: { flexDirection: 'row-reverse' },
  startLabel: { fontSize: 16, fontWeight: '800' },
  dialog: { borderRadius: radius.xl, maxWidth: 520, width: '94%', alignSelf: 'center' },
  flex: { flex: 1 },
});
