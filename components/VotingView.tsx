'use client';

/*
================================================================================
VOTING VIEW COMPONENT
================================================================================
Displays player journey replay with real-time voting on submissions.
Shows GPS path animation, submission markers, and street view integration.
Features yellow submission markers and blue category markers on completed tracks.
================================================================================
*/

import { useState, useEffect, useRef, useMemo, useCallback, Fragment } from 'react';

import { GoogleMap, useJsApiLoader, Polyline, MarkerF, StreetViewPanorama, Circle, OverlayViewF, OverlayView } from '@react-google-maps/api';
import toast from 'react-hot-toast';
import { FaInfoCircle, FaUndoAlt, FaUsers } from 'react-icons/fa';

import { getHostToken } from '@/lib/hostToken';
import { useT } from '@/lib/i18n/I18nProvider';

import PlayerManagementPanel from './game/PlayerManagementPanel';
import { supabase } from '../lib/supabase';
import { resolveHint } from './streetview/streetViewHelpers';
import { mapOptions, GOOGLE_MAPS_LIBRARIES } from './utils/mapUtils';
import { VotingViewProps, Submission, PathPoint } from './utils/types';
import { useViewport } from './utils/useViewport';
import { hasHyped, isScaleCategory, tallyVotes, tallyScale, HYPE_PREFIX } from './utils/votes';
import { VotingPanel } from './voting/VotingPanel';

const MAX_ANIMATION_DURATION = 8000;
// Closest zoom used when framing a route. fitBounds zooms as far as the map goes
// (22) when every point sits on nearly the same spot — a player who barely moved —
// and the map then shows no tiles at all, just a blank white area.
const MAX_ROUTE_ZOOM = 17;

const fitRoute = (map: google.maps.Map, points: { lat: number; lng: number }[]) => {
    const bounds = new window.google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
    map.fitBounds(bounds, 80);
    const capZoom = () => {
        const zoom = map.getZoom();
        if (typeof zoom === 'number' && zoom > MAX_ROUTE_ZOOM) map.setZoom(MAX_ROUTE_ZOOM);
    };
    // fitBounds applies its zoom at once on a laid-out map, later on one that is
    // still sizing itself, so check both now and once the map settles.
    capZoom();
    window.google.maps.event.addListenerOnce(map, 'idle', capZoom);
};

// Distinct colours for the simultaneous teammate paths in a team round.
const PATH_COLORS = ['#ffffff', '#f5b800', '#4ade80', '#fb923c', '#60a5fa', '#f87171'];

interface PlayerWithPaths {
    id: string;
    name: string;
    bingo_board?: string[];
    team?: number;
    path: PathPoint[];
}

interface PlayerRoundData {
    player: PlayerWithPaths;
    color: string;
    rawPath: PathPoint[];
    totalDist: number;
    dists: number[];
    subProgressions: { sub: Submission; progress: number }[];
}

// Marker position + drawn polyline portion for a shared, distance-normalized
// progress (0..1), so every player in a round starts, pauses and finishes together.
const computePartial = (pd: PlayerRoundData, progress: number): { currentPoint: PathPoint | null; partialPath: PathPoint[] } => {
    const { rawPath, totalDist, dists } = pd;
    if (rawPath.length === 0) return { currentPoint: null, partialPath: [] };
    if (progress <= 0 || totalDist === 0 || rawPath.length < 2) {
        return { currentPoint: rawPath[0], partialPath: [rawPath[0]] };
    }
    if (progress >= 1) {
        return { currentPoint: rawPath[rawPath.length - 1], partialPath: rawPath };
    }

    const targetDist = progress * totalDist;
    let idx = 0;
    while (idx < dists.length - 2 && dists[idx + 1] < targetDist) {
        idx++;
    }
    const p1 = rawPath[idx];
    const p2 = rawPath[idx + 1];
    const segmentDist = dists[idx + 1] - dists[idx];
    const t = segmentDist === 0 ? 0 : (targetDist - dists[idx]) / segmentDist;

    let dLng = p2.lng - p1.lng;
    if (dLng > 180) dLng -= 360;
    else if (dLng < -180) dLng += 360;

    let currentLng = p1.lng + dLng * t;
    if (currentLng > 180) currentLng -= 360;
    else if (currentLng < -180) currentLng += 360;

    const currentPoint = {
        lat: p1.lat + (p2.lat - p1.lat) * t,
        lng: currentLng,
        timestamp: p1.timestamp + (p2.timestamp - p1.timestamp) * t,
    };
    const partialPath = rawPath.slice(0, idx + 1);
    partialPath.push(currentPoint);
    return { currentPoint, partialPath };
};

interface BingoCategory {
    categoryName: string;
    score?: number;
    matchedPlaces: {
        name: string;
        lat: number;
        lng: number;
    }[];
}

// Street View throws on a NaN/undefined heading, pitch or zoom (some submissions
// carry null pov fields). Coerce to a safe finite value before touching the pano.
const finiteOr = (v: number | null | undefined, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

// How to open a submission's panorama: by its exact pano id where we recorded one,
// otherwise by coordinates (submissions predating pano_id). `pano` and `position`
// are mutually exclusive in StreetViewPanoramaOptions — passing both lets the
// coordinate lookup win, which is exactly the nearest-pano guess we're avoiding.
const panoTarget = (sub: Submission): google.maps.StreetViewPanoramaOptions => (sub.pano_id ? { pano: sub.pano_id } : { position: { lat: sub.lat, lng: sub.lng } });

const getDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    let dLng = Math.abs(lng1 - lng2);
    if (dLng > 180) dLng = 360 - dLng;
    return Math.sqrt(Math.pow(lat1 - lat2, 2) + Math.pow(dLng, 2));
};

export function VotingView({ gameId, isHost, playerId, players, teamMode, onFinishGame, isDeveloper = false, hintByCategory = {}, labelByCategory = {}, votingMode = 'yes_no', categoryVoteModes = {}, anonymousVoting = false, onlinePlayers = [], gameHostId, kickPlayer, banPlayer, makeHost }: VotingViewProps) {
    const { t } = useT();
    const { isNarrow } = useViewport();
    const isNarrowRef = useRef(isNarrow);
    useEffect(() => {
        isNarrowRef.current = isNarrow;
    }, [isNarrow]);
    const [gameCategories, setGameCategories] = useState<string[]>([]);
    const [gridSize, setGridSize] = useState<number>(3);
    const [gameMode, setGameMode] = useState<string>('list');
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [playersWithPaths, setPlayersWithPaths] = useState<PlayerWithPaths[]>([]);
    const [shownSubIds, setShownSubIds] = useState<Set<string>>(new Set());
    const [categoryDetails, setCategoryDetails] = useState<BingoCategory[]>([]);
    const [generationRadius, setGenerationRadius] = useState<number>(1000);
    // Preset category target positions, persisted on the game at import time, shown
    // as sign-green markers once a journey completes.
    const [presetPositions, setPresetPositions] = useState<{ categoryName: string; lat: number; lng: number }[]>([]);
    const [startingPoint, setStartingPoint] = useState<{
        lat: number;
        lng: number;
    } | null>(null);

    const [currentRoundIndex, setCurrentRoundIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isLineComplete, setIsLineComplete] = useState(false);

    // Authoritative voting cursor, persisted on the games row and written only by
    // the host. `voting_active_sub_id` is the submission everyone is voting on
    // right now (null = round start / host still animating toward the first card).
    // Non-hosts render whatever this names; the host publishes it as its own
    // replay animation reaches each card. This is what keeps every device on the
    // same submission and lets a reloading player resume mid-round.
    // `voting_line_complete` distinguishes the two states that both look like
    // "no active card": the host animating between two submissions, and the host
    // having finished the round. Without it a non-host could not tell whether to
    // keep replaying or to show the finished board.
    const [cursorSubId, setCursorSubId] = useState<string | null>(null);
    const [cursorLineComplete, setCursorLineComplete] = useState(false);
    // Last cursor value this device has acted on — see the non-host follow effect.
    // missingSubFetchRef dedupes the catch-up refetch for a card we don't have.
    const lastCursorRef = useRef<{ sub: string | null; complete: boolean } | null>(null);
    const missingSubFetchRef = useRef<string | null>(null);
    // Highest voting_cursor_seq this device has seen or written. The host's RPC
    // writes can reach the database out of order, so set_voting_cursor drops any
    // write that is not newer, and every device ignores an older realtime echo or
    // refetch with the same rule — otherwise a late "release" overwrote the next
    // card and the room split between two cards.
    const cursorSeqRef = useRef(0);
    const hostRestoredRef = useRef(false);
    const [showPlayers, setShowPlayers] = useState(false);
    // Skip-to-podium needs a confirm step: it ends voting for everyone and jumps
    // straight to the results, discarding any not-yet-voted subjects.
    const [showSkipConfirm, setShowSkipConfirm] = useState(false);

    const [activeSubmission, setActiveSubmission] = useState<Submission | null>(null);
    const [lastActiveSub, setLastActiveSub] = useState<Submission | null>(null);

    const [isStreetViewVisible, setIsStreetViewVisible] = useState(false);
    const [isDataLoaded, setIsDataLoaded] = useState(false);

    const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);

    const polylineRefs = useRef<Map<string, google.maps.Polyline>>(new Map());
    const movingMarkerRefs = useRef<Map<string, google.maps.Marker>>(new Map());
    const progressBarRef = useRef<HTMLDivElement | null>(null);

    const animationProgressRef = useRef(0);
    const lastTimeRef = useRef(0);
    const shownSubIdsRef = useRef<Set<string>>(new Set());
    // Game-wide voted-on tally, unlike shownSubIdsRef which is cleared every round
    // — powers the overall "X of Y submissions voted" progress counter.
    const allShownSubIdsRef = useRef<Set<string>>(new Set());
    const [allShownSubIds, setAllShownSubIds] = useState<Set<string>>(new Set());
    const rAFRef = useRef(0);
    const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());
    const streetViewPanoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
    // The map framing captured the moment the animation pauses on a category, so any
    // manual zoom done while inspecting can be undone when the journey continues.
    const prePauseViewRef = useRef<{ zoom: number; center: google.maps.LatLngLiteral } | null>(null);

    const dummyPath = useMemo(() => [], []);
    const dummyPos = useMemo(() => ({ lat: 20, lng: 0 }), []);

    const [maxItemsPerColumn, setMaxItemsPerColumn] = useState(8);
    const categoryRef = useRef<HTMLDivElement>(null);

    const [categorySource, setCategorySource] = useState<string>('manual');
    const [hoveredFinalMarker, setHoveredFinalMarker] = useState<{
        lat: number;
        lng: number;
        categoryNames: string[];
    } | null>(null);
    const [selectedFinalMarker, setSelectedFinalMarker] = useState<{
        lat: number;
        lng: number;
        categoryNames: string[];
    } | null>(null);
    const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
    const [optimalHeading, setOptimalHeading] = useState<number | null>(null);

    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
        libraries: GOOGLE_MAPS_LIBRARIES,
    });

    // A "round" is the unit being replayed: a single player in FFA, or a whole
    // team in team mode. Team rounds animate every teammate's path at once.
    const rounds = useMemo<{ team: number | undefined; players: PlayerWithPaths[] }[]>(() => {
        if (teamMode === 'teams') {
            const byTeam = new Map<number, PlayerWithPaths[]>();
            const solo: { team: number | undefined; players: PlayerWithPaths[] }[] = [];
            playersWithPaths.forEach((p) => {
                if (p.team === undefined || p.team < 0) {
                    solo.push({ team: p.team, players: [p] });
                    return;
                }
                if (!byTeam.has(p.team)) byTeam.set(p.team, []);
                byTeam.get(p.team)!.push(p);
            });
            const teamRounds = Array.from(byTeam.entries())
                .sort((a, b) => a[0] - b[0])
                .map(([team, players]) => ({ team, players }));
            return [...teamRounds, ...solo];
        }
        return playersWithPaths.map((p) => ({ team: p.team, players: [p] }));
    }, [playersWithPaths, teamMode]);

    const currentRound = rounds[currentRoundIndex];
    const roundPlayers = useMemo(() => currentRound?.players ?? [], [currentRound]);
    const roundPlayerIds = useMemo(() => new Set(roundPlayers.map((p) => p.id)), [roundPlayers]);
    const roundTeam = currentRound?.team;
    // Anonymous voting: never reveal whose journey/submission is on screen. The
    // replay path still shows, just not the name behind it.
    const playerLabel = useCallback((name: string) => (anonymousVoting ? t('voting.anonymousPlayer') : name), [anonymousVoting, t]);
    const roundLabel = useMemo(() => (anonymousVoting ? t('voting.anonymousPlayer') : roundPlayers.map((p) => p.name).join(' & ')), [roundPlayers, anonymousVoting, t]);

    const activeSubLatest = useMemo(() => {
        if (activeSubmission && roundPlayerIds.has(activeSubmission.player_id)) {
            return submissions.find((s) => s.id === activeSubmission.id) || null;
        }
        return null;
    }, [activeSubmission, submissions, roundPlayerIds]);

    useEffect(() => {
        // Only auto-show street view for active submissions, not for manual selections
        if (selectedFinalMarker || selectedSubmission) {
            return; // Don't override manual selections
        }

        const delay = activeSubLatest ? 500 : 0;

        const timer = setTimeout(() => {
            setIsStreetViewVisible(!!activeSubLatest);
        }, delay);

        return () => clearTimeout(timer);
    }, [activeSubLatest, selectedFinalMarker, selectedSubmission]);

    // Fetch optimal heading from Street View metadata to match overlay preview
    useEffect(() => {
        if (!selectedFinalMarker || !isLoaded) return;

        const fetchOptimalHeading = async () => {
            try {
                const response = await fetch(`https://maps.googleapis.com/maps/api/streetview/metadata?location=${selectedFinalMarker.lat},${selectedFinalMarker.lng}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`);
                const data = await response.json();
                if (data.status === 'OK' && data.heading !== undefined) {
                    setOptimalHeading(data.heading);
                } else {
                    setOptimalHeading(null);
                }
            } catch (error) {
                console.error('Error fetching Street View metadata:', error);
                setOptimalHeading(null);
            }
        };

        fetchOptimalHeading();
    }, [selectedFinalMarker, isLoaded]);

    // Manually set POV on Street View Panorama after it loads
    useEffect(() => {
        if (streetViewPanoramaRef.current && selectedFinalMarker && optimalHeading !== null) {
            setTimeout(() => {
                streetViewPanoramaRef.current?.setPov({
                    heading: optimalHeading,
                    pitch: 0,
                });
            }, 500); // Small delay to ensure panorama is fully loaded
        }
    }, [selectedFinalMarker, optimalHeading]);

    useEffect(() => {
        const calculateCapacity = () => {
            if (categoryRef.current) {
                const containerHeight = categoryRef.current.clientHeight;

                const TILE_HEIGHT = 30;
                const GAP = 12;
                const itemsThatFit = Math.floor(containerHeight / (TILE_HEIGHT + GAP));
                setMaxItemsPerColumn(Math.max(3, itemsThatFit));
            }
        };
        calculateCapacity();
        window.addEventListener('resize', calculateCapacity);
        return () => window.removeEventListener('resize', calculateCapacity);
    }, []);

    const displaySub = activeSubLatest || lastActiveSub;

    // Point the panorama at exactly what the player framed when they submitted.
    // setPano over setPosition wherever the pano id was recorded: coordinates only
    // resolve to the NEAREST panorama, which is not always the one they stood in
    // (photospheres and indoor tours metres off the road, junctions, coverage
    // refreshed since the game), and landing on a neighbour applies the stored
    // heading from the wrong vantage point — the claimed thing simply isn't there.
    const applySubmissionView = useCallback((sub: Submission | null | undefined) => {
        const pano = streetViewPanoramaRef.current;
        if (!pano || !sub) return;
        if (sub.pano_id) pano.setPano(sub.pano_id);
        else pano.setPosition({ lat: sub.lat, lng: sub.lng });
        pano.setPov({ heading: finiteOr(sub.heading, 0), pitch: finiteOr(sub.pitch, 0) });
        pano.setZoom(finiteOr(sub.zoom, 3));
    }, []);

    // Re-apply the active submission's exact viewpoint each time a NEW one surfaces,
    // instead of keeping the previous submission's manual pan/zoom. Keyed on the
    // submission id (not the object) so an incoming vote — which produces a fresh
    // displaySub object with the same location/POV — never yanks the camera back
    // while the local user is looking around.
    useEffect(() => {
        if (selectedSubmission || selectedFinalMarker) return;
        applySubmissionView(displaySub);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [displaySub?.id, selectedSubmission, selectedFinalMarker]);

    // The submission currently framed in the Street View panel, whichever way it
    // got there — the voting card, or a marker clicked on the finished board.
    const viewedSub = selectedSubmission ?? (selectedFinalMarker ? null : displaySub);

    const handleResetView = useCallback(() => {
        if (viewedSub) {
            applySubmissionView(viewedSub);
            return;
        }
        // A target marker has no submitted viewpoint — its "original" is the
        // metadata heading the overlay preview was framed with.
        const pano = streetViewPanoramaRef.current;
        if (!pano || !selectedFinalMarker) return;
        pano.setPosition({ lat: selectedFinalMarker.lat, lng: selectedFinalMarker.lng });
        pano.setPov({ heading: optimalHeading ?? 0, pitch: 0 });
        pano.setZoom(3);
    }, [viewedSub, selectedFinalMarker, optimalHeading, applySubmissionView]);

    const currentBoard = useMemo(() => {
        const board = roundPlayers[0]?.bingo_board;
        if (board && board.length > 0) {
            return board;
        }
        return gameCategories.slice(0, gameMode === 'list' ? gameCategories.length : gridSize * gridSize);
    }, [roundPlayers, gameCategories, gridSize, gameMode]);

    // Who may vote on the active card: everyone currently in the game (the live
    // `players` prop) except the round's own player/team. Not playersWithPaths:
    // that list only holds players who moved in Street View (it drives the replay),
    // so a player who never entered Street View could vote but was not counted, and
    // the card auto-advanced before their vote. It is also fetched once on mount,
    // so a kicked player would keep blocking completion.
    const eligibleVoters = useMemo(() => players.filter((p) => (teamMode === 'teams' ? p.team !== roundTeam : !roundPlayerIds.has(p.id))), [players, teamMode, roundTeam, roundPlayerIds]);

    const votingStats = useMemo(() => {
        let isComplete = false;
        let cast = 0;
        let eligibleCount = 0;
        if (activeSubLatest) {
            const votesMap = activeSubLatest.votes || {};
            eligibleCount = eligibleVoters.length;
            // A voter's yes/no/scale vote is stored under their plain id (hype cheers
            // use the `hype:` prefix and don't count), so a present id key = a vote cast.
            cast = eligibleVoters.filter((p) => Object.prototype.hasOwnProperty.call(votesMap, p.id)).length;
            isComplete = cast >= eligibleCount || eligibleCount === 0;
        }
        return { isComplete, cast, eligibleCount };
    }, [activeSubLatest, eligibleVoters]);

    // Eligible voters for the active card who haven't voted AND have no live
    // connection — i.e. people who left. They keep the tally from completing, so
    // we surface them (and nudge the host to accept) rather than auto-dropping them.
    const offlineBlockers = useMemo(() => {
        if (!activeSubLatest) return [] as typeof eligibleVoters;
        const votesMap = activeSubLatest.votes || {};
        return eligibleVoters.filter((p) => !Object.prototype.hasOwnProperty.call(votesMap, p.id) && !onlinePlayers.includes(p.id));
    }, [activeSubLatest, eligibleVoters, onlinePlayers]);

    // Nudge the host once per card when an offline player is blocking completion.
    const offlineToastedSubRef = useRef<string | null>(null);
    useEffect(() => {
        if (!isHost || !activeSubLatest || offlineBlockers.length === 0) return;
        if (offlineToastedSubRef.current === activeSubLatest.id) return;
        offlineToastedSubRef.current = activeSubLatest.id;
        toast(t('voting.offlineHostHint', { player: offlineBlockers.map((p) => p.name).join(', ') }));
    }, [isHost, activeSubLatest, offlineBlockers, t]);

    // Advance to a round and wipe the replay back to its start. Mirrors the old
    // 'next_player' broadcast handler. Called from the two places a round change
    // originates — the realtime games callback and the host's Next-Player click —
    // never from an effect (React flags cascading setState there). Deduping on the
    // current round stops the host resetting twice when its own cursor write echoes.
    // Declared above the realtime subscription so the compiler is happy for the
    // once-created channel callback to read the latest version through applyRoundRef.
    const applyRoundIndex = (idx: number) => {
        if (currentRoundIndex === idx) return;
        setCurrentRoundIndex(idx);
        setActiveSubmission(null);
        // Close any manually-opened Street View so the next player starts on the map.
        setIsStreetViewVisible(false);
        setSelectedSubmission(null);
        setSelectedFinalMarker(null);
        setIsPaused(false);
        setIsLineComplete(false);
        // The new round republishes its cursor from scratch; forget what we acted
        // on in the old one so an identical value still registers as a change.
        lastCursorRef.current = null;
        // Drop the old round's saved map view, or un-pausing into the new round
        // restores it over the fresh framing of the new route.
        prePauseViewRef.current = null;
        shownSubIdsRef.current.clear();
        setShownSubIds(new Set());
        animationProgressRef.current = 0;
        if (progressBarRef.current) progressBarRef.current.style.transform = `scale${isNarrowRef.current ? 'X' : 'Y'}(0)`;
    };
    const applyRoundRef = useRef(applyRoundIndex);
    // The realtime channel is created once (keyed on gameId), so its callbacks read
    // the live host status through a ref rather than a stale closure.
    const isHostRef = useRef(isHost);
    useEffect(() => {
        applyRoundRef.current = applyRoundIndex;
        isHostRef.current = isHost;
    });

    // Data Fetching
    useEffect(() => {
        const fetchData = async () => {
            const { data: gData } = await supabase.from('games').select('categories, grid_size, game_mode, category_details, generation_radius, starting_point, category_source, preset_categories, voting_round_index, voting_active_sub_id, voting_line_complete, voting_cursor_seq').eq('id', gameId).single();

            if (gData) {
                setGameCategories(gData.categories || []);
                setGridSize(gData.grid_size || 3);
                setGameMode(gData.game_mode || 'list');
                setCategoryDetails(gData.category_details || []);
                setGenerationRadius(gData.generation_radius || 1000);
                setCategorySource(gData.category_source || 'manual');
                setStartingPoint(gData.starting_point !== 'open-world' && gData.category_source !== 'manual' ? JSON.parse(gData.starting_point) : null);
                if (Array.isArray(gData.preset_categories)) setPresetPositions(gData.preset_categories);
                // Seed the cursor so a mid-voting reload resumes on the current
                // round/card instead of restarting the replay from player one.
                // Seed the round directly (not via applyRoundIndex) so a mid-voting
                // reload lands on the current round without wiping the restored card.
                // Skipped if a newer cursor already arrived over realtime meanwhile.
                const seq = gData.voting_cursor_seq ?? 0;
                if (seq >= cursorSeqRef.current) {
                    cursorSeqRef.current = seq;
                    setCurrentRoundIndex(gData.voting_round_index ?? 0);
                    setCursorSubId(gData.voting_active_sub_id ?? null);
                    setCursorLineComplete(gData.voting_line_complete === true);
                }
            }

            const { data: subData } = await supabase.from('submissions').select('*').eq('game_id', gameId);
            if (subData) setSubmissions(subData);

            await fetchPlayers();
            setIsDataLoaded(true);
        };

        // Rounds are indexed into this list, and the published cursor only carries
        // the index, so every device must build the exact same list. Two things
        // broke that: the query had no ORDER BY (row order changes whenever a row
        // is updated), and each player's final path flush is still in flight when
        // voting opens, so devices that fetched a moment apart got different paths
        // — or none, which dropped the player and shifted every later round. Order
        // by id, and refetch whenever a player row changes so all devices converge
        // on the final paths.
        const fetchPlayers = async () => {
            const { data: pData } = await supabase.from('players').select('id, name, team, path, bingo_board').eq('game_id', gameId).order('id');
            if (!pData) return;
            const validPlayers = pData.filter((p) => p.path && p.path.length > 0);
            // Skip identical data so the replay isn't restarted for nothing.
            const signature = (list: PlayerWithPaths[]) => list.map((p) => `${p.id}:${p.team}:${p.path.length}`).join('|');
            setPlayersWithPaths((prev) => (prev.length > 0 && signature(prev) === signature(validPlayers) ? prev : validPlayers));
        };
        let playersRefetchTimer: ReturnType<typeof setTimeout> | undefined;
        const schedulePlayersRefetch = () => {
            clearTimeout(playersRefetchTimer);
            playersRefetchTimer = setTimeout(() => void fetchPlayers(), 400);
        };

        // Adopt a published cursor unless it is older than one already applied.
        const applyCursor = (g: { voting_round_index?: number; voting_active_sub_id?: string | null; voting_line_complete?: boolean; voting_cursor_seq?: number }) => {
            const seq = g.voting_cursor_seq ?? 0;
            if (seq < cursorSeqRef.current) return;
            cursorSeqRef.current = seq;
            if (typeof g.voting_round_index === 'number') applyRoundRef.current(g.voting_round_index);
            setCursorSubId(g.voting_active_sub_id ?? null);
            setCursorLineComplete(g.voting_line_complete === true);
        };

        fetchData();

        // Catch-up refetch of the authoritative voting state (cursor + votes).
        // Postgres changes missed while the websocket was down are NOT replayed on
        // reconnect, so without this a device that blipped offline (mobile tab
        // backgrounded, flaky wifi) stays frozen on a stale card — the reported
        // "voting cursor didn't advance / stuck on the category list" desync. The
        // host is the cursor's sole writer, so it only refreshes votes here and
        // keeps driving its own replay; non-hosts re-adopt the published cursor.
        const resyncVotingState = async () => {
            const [{ data: gData }, { data: subData }] = await Promise.all([supabase.from('games').select('voting_round_index, voting_active_sub_id, voting_line_complete, voting_cursor_seq').eq('id', gameId).single(), supabase.from('submissions').select('*').eq('game_id', gameId)]);
            if (subData) setSubmissions(subData);
            if (gData && !isHostRef.current) applyCursor(gData);
            void fetchPlayers();
        };

        let channelDropped = false;
        let firstSubscribe = true;
        const channel = supabase
            .channel(`voting-journey-${gameId}`)
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'submissions',
                    filter: `game_id=eq.${gameId}`,
                },
                (payload) => {
                    setSubmissions((prev) => prev.map((s) => (s.id === payload.new.id ? { ...s, votes: payload.new.votes } : s)));
                },
            )
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'games',
                    filter: `id=eq.${gameId}`,
                },
                (payload) => {
                    // The voting cursor is the single source of truth for round +
                    // active card. Round changes are picked up here (replacing the
                    // old 'next_player' broadcast) and reset the replay via
                    // applyRoundIndex (a subscription callback, so setState is fine).
                    applyCursor(payload.new as { voting_round_index?: number; voting_active_sub_id?: string | null; voting_line_complete?: boolean; voting_cursor_seq?: number });
                },
            )
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'players',
                    filter: `game_id=eq.${gameId}`,
                },
                schedulePlayersRefetch,
            )
            .subscribe((channelStatus) => {
                if (channelStatus === 'SUBSCRIBED') {
                    // A path flush that committed between fetchData() and this
                    // subscription would otherwise never reach this device.
                    if (firstSubscribe) {
                        firstSubscribe = false;
                        schedulePlayersRefetch();
                    }
                    // Only refetch after an actual drop — the first SUBSCRIBED is
                    // already covered by fetchData().
                    if (channelDropped) {
                        channelDropped = false;
                        void resyncVotingState();
                    }
                } else if (channelStatus === 'CHANNEL_ERROR' || channelStatus === 'TIMED_OUT' || channelStatus === 'CLOSED') {
                    channelDropped = true;
                }
            });
        // NOTE: no 'finish_game' handler — finishing is driven by the page-level
        // games status subscription, which re-renders straight to PodiumView.

        // Belt-and-suspenders for mobile: a backgrounded tab often silently drops
        // the socket without emitting CLOSED; re-sync when it becomes visible again.
        const onVisible = () => {
            if (document.visibilityState === 'visible') void resyncVotingState();
        };
        document.addEventListener('visibilitychange', onVisible);

        return () => {
            clearTimeout(playersRefetchTimer);
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [gameId]);

    // Path Calculations — one entry per player in the current round, each measured by
    // its own cumulative distance so a shared 0..1 progress maps everyone proportionally.
    const roundData = useMemo<PlayerRoundData[]>(() => {
        return roundPlayers.map((player, idx) => {
            const rawPath = player.path || [];
            let totalDist = 0;
            const dists = [0];

            for (let i = 0; i < rawPath.length - 1; i++) {
                totalDist += getDistance(rawPath[i].lat, rawPath[i].lng, rawPath[i + 1].lat, rawPath[i + 1].lng);
                dists.push(totalDist);
            }

            const subsForPlayer = submissions.filter((s) => s.player_id === player.id);
            const subProgressions = subsForPlayer.map((sub) => {
                let bestProgress = 0;
                // Prefer matching by capture time (same clock as the path) so an overwrite
                // surfaces where it was re-taken; fall back to nearest-in-space without it.
                if (typeof sub.captured_at === 'number' && rawPath.length > 0 && totalDist > 0) {
                    // Snap to the last point recorded at or before capture — that's where the
                    // player stood when they submitted. The path is chronological, so this is
                    // a floor. Matching the *nearest* timestamp instead drifts one step ahead
                    // when the player moved to the next pano right after submitting.
                    let floorIdx = -1;
                    for (let i = 0; i < rawPath.length; i++) {
                        if (rawPath[i].timestamp <= sub.captured_at) floorIdx = i;
                        else break;
                    }
                    if (floorIdx >= 0) {
                        bestProgress = dists[floorIdx] / totalDist;
                    } else {
                        // Capture predates the whole path — fall back to nearest in time.
                        let bestDelta = Infinity;
                        for (let i = 0; i < rawPath.length; i++) {
                            const delta = Math.abs(rawPath[i].timestamp - sub.captured_at);
                            if (delta < bestDelta) {
                                bestDelta = delta;
                                bestProgress = dists[i] / totalDist;
                            }
                        }
                    }
                } else {
                    let minDistance = Infinity;
                    for (let i = 0; i < rawPath.length; i++) {
                        const d = getDistance(rawPath[i].lat, rawPath[i].lng, sub.lat, sub.lng);
                        if (d < minDistance) {
                            minDistance = d;
                            bestProgress = totalDist === 0 ? 0 : dists[i] / totalDist;
                        }
                    }
                }
                return { sub, progress: bestProgress };
            });

            return { player, color: PATH_COLORS[idx % PATH_COLORS.length], rawPath, totalDist, dists, subProgressions };
        });
    }, [roundPlayers, submissions]);

    // All teammate submissions sorted by progress, so the animation can pause at
    // whichever submission comes next across the whole team.
    // Several cards often share one spot on the path (more than one category found
    // at the same panorama), so ties are broken by capture time, then id —
    // otherwise each device kept its own fetch order and paused on a different card.
    const allSubProgressions = useMemo(() => roundData.flatMap((pd) => pd.subProgressions).sort((a, b) => a.progress - b.progress || (a.sub.captured_at ?? 0) - (b.sub.captured_at ?? 0) || (a.sub.id < b.sub.id ? -1 : a.sub.id > b.sub.id ? 1 : 0)), [roundData]);

    const allRoundPoints = useMemo(() => roundData.flatMap((pd) => pd.rawPath), [roundData]);

    // Host-only: publish the authoritative cursor. p_host_id carries the host
    // capability token (see set_voting_cursor), read straight from localStorage.
    // Retried once. This write is the only thing that moves everyone else along, so
    // dropping it to a transient network blip strands every other device on the
    // previous card until the host happens to reach the next one.
    const writeCursor = useCallback(
        (roundIndex: number, subId: string | null, lineComplete = false) => {
            if (!isHost) return;
            // The retry reuses the same seq, so it can never overwrite a newer write.
            const seq = cursorSeqRef.current + 1;
            cursorSeqRef.current = seq;
            const publish = () => supabase.rpc('set_voting_cursor', { p_game_id: gameId, p_host_id: getHostToken(gameId), p_round_index: roundIndex, p_active_sub_id: subId, p_line_complete: lineComplete, p_seq: seq });
            publish().then(({ data, error }) => {
                if (!error && data?.success !== false) return;
                console.error('set_voting_cursor failed, retrying:', error || data?.error);
                setTimeout(() => {
                    publish().then(({ data: retryData, error: retryError }) => {
                        if (retryError || retryData?.success === false) console.error('set_voting_cursor retry failed:', retryError || retryData?.error);
                    });
                }, 1000);
            });
        },
        [isHost, gameId],
    );

    // Paint every teammate's path + moving marker at a shared 0..1 progress.
    const drawAtProgress = useCallback(
        (progress: number) => {
            for (const pd of roundData) {
                const { currentPoint, partialPath } = computePartial(pd, progress);
                const pl = polylineRefs.current.get(pd.player.id);
                const mk = movingMarkerRefs.current.get(pd.player.id);
                if (pl) pl.setPath(partialPath);
                if (mk && currentPoint) mk.setPosition(currentPoint);
            }
            animationProgressRef.current = progress;
            if (progressBarRef.current) progressBarRef.current.style.transform = `scale${isNarrowRef.current ? 'X' : 'Y'}(${progress})`;
        },
        [roundData],
    );

    // Jump the replay directly onto a submission (used to follow the host's cursor
    // on non-host devices and to restore a reloaded device). Everything up to and
    // including this card counts as already shown.
    const snapToSub = useCallback(
        (sub: Submission) => {
            const targetIdx = allSubProgressions.findIndex((sp) => sp.sub.id === sub.id);
            const p = targetIdx >= 0 ? allSubProgressions[targetIdx].progress : animationProgressRef.current;
            // Mark by position in the shared order, not by progress <= p: cards tied
            // with this one but due after it must stay unshown, or this device's
            // replay would skip them and run ahead to a card the host isn't on.
            allSubProgressions.forEach((sp, idx) => {
                if (targetIdx >= 0 ? idx <= targetIdx : sp.progress <= p) {
                    shownSubIdsRef.current.add(sp.sub.id);
                    allShownSubIdsRef.current.add(sp.sub.id);
                }
            });
            shownSubIdsRef.current.add(sub.id);
            allShownSubIdsRef.current.add(sub.id);
            setShownSubIds(new Set(shownSubIdsRef.current));
            setAllShownSubIds(new Set(allShownSubIdsRef.current));
            drawAtProgress(p);
            setActiveSubmission(sub);
            setLastActiveSub(sub);
            setIsLineComplete(false);
            setIsPaused(true);
        },
        [allSubProgressions, drawAtProgress],
    );

    // Map Init — frame the entire round so every teammate's path stays visible.
    useEffect(() => {
        if (!mapInstance || allRoundPoints.length === 0) return;

        const initMap = () => {
            if (allRoundPoints.length > 1) {
                fitRoute(mapInstance, allRoundPoints);
            } else {
                mapInstance.setZoom(15);
                mapInstance.setCenter(allRoundPoints[0]);
            }
        };

        if (animationProgressRef.current === 0) {
            initMap();
        }
    }, [mapInstance, allRoundPoints]);

    const calculatedDuration = useMemo(() => {
        const numPoints = roundData.reduce((max, pd) => Math.max(max, pd.rawPath.length), 0);
        if (numPoints <= 10) return MAX_ANIMATION_DURATION * 0.25;
        if (numPoints <= 50) return MAX_ANIMATION_DURATION * 0.5;
        return MAX_ANIMATION_DURATION;
    }, [roundData]);

    // Animation Loop — drives every teammate's path off one shared, normalized
    // progress. The map is framed to the whole round up front (no per-frame recenter).
    //
    // EVERY device runs this, not just the host. It used to be host-only, so a
    // non-host's route never actually moved: it was redrawn only in the instant a
    // cursor jump landed, which looked frozen (and stayed frozen for good if the
    // jump beat the polylines' onLoad). The host is still the sole authority — it
    // is the only one that publishes the cursor, and the only one that may RESUME
    // off its own vote tally. A non-host pauses at each card exactly like the host
    // and waits for the published cursor to release it, so nobody can race ahead.
    useEffect(() => {
        if (!mapInstance || isPaused || isLineComplete || roundData.length === 0) return;
        if (!roundData.some((pd) => pd.rawPath.length > 0)) return;

        lastTimeRef.current = performance.now();

        const animate = (time: DOMHighResTimeStamp) => {
            let delta = time - lastTimeRef.current;
            if (delta > 100) delta = 16.66;

            lastTimeRef.current = time;

            let progress = animationProgressRef.current + delta / calculatedDuration;
            let hitSub = false;

            if (progress >= 1) progress = 1;

            // Next submission to surface across all teammates, in progress order.
            let crossedSub = allSubProgressions.find((sp) => sp.progress <= progress && !shownSubIdsRef.current.has(sp.sub.id));

            if (progress === 1 && !crossedSub) {
                const unshownSub = allSubProgressions.find((sp) => !shownSubIdsRef.current.has(sp.sub.id));
                if (unshownSub) crossedSub = unshownSub;
            }

            if (crossedSub) {
                shownSubIdsRef.current.add(crossedSub.sub.id);
                allShownSubIdsRef.current.add(crossedSub.sub.id);
                setActiveSubmission(crossedSub.sub);
                setLastActiveSub(crossedSub.sub);
                setIsPaused(true);
                setShownSubIds(new Set(shownSubIdsRef.current));
                setAllShownSubIds(new Set(allShownSubIdsRef.current));
                progress = crossedSub.progress;
                hitSub = true;
                // Publish this card so every other device votes on it too.
                writeCursor(currentRoundIndex, crossedSub.sub.id, false);
            }

            animationProgressRef.current = progress;

            if (progressBarRef.current) {
                progressBarRef.current.style.transform = `scale${isNarrow ? 'X' : 'Y'}(${progress})`;
            }

            // Advance every teammate to the same shared progress: when one pauses on a
            // found category, the others freeze partway between two of theirs.
            for (const pd of roundData) {
                const { currentPoint, partialPath } = computePartial(pd, progress);
                const pl = polylineRefs.current.get(pd.player.id);
                const mk = movingMarkerRefs.current.get(pd.player.id);
                if (pl) pl.setPath(partialPath);
                if (mk && currentPoint) mk.setPosition(currentPoint);
            }

            if (progress >= 1 && !hitSub) {
                setIsLineComplete(true);
                // Publish the finished round: a null card alone would read as
                // "still animating" and leave everyone else replaying.
                writeCursor(currentRoundIndex, null, true);
            } else if (!hitSub) {
                rAFRef.current = requestAnimationFrame(animate);
            }
        };

        rAFRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(rAFRef.current);
    }, [isPaused, isLineComplete, mapInstance, roundData, allSubProgressions, calculatedDuration, isNarrow, writeCursor, currentRoundIndex]);

    // Repaint the route whenever the polylines and markers (re)mount. drawAtProgress
    // writes straight onto the Google objects, so a draw issued before their onLoad
    // registered them — a cursor jump landing while the map was still mounting —
    // vanished, leaving the route frozen at the start until the next card.
    useEffect(() => {
        if (!mapInstance || roundData.length === 0) return;
        drawAtProgress(animationProgressRef.current);
    }, [mapInstance, roundData, drawAtProgress]);

    // On completion, re-fit so all teammate paths are framed together.
    useEffect(() => {
        if (isLineComplete && mapInstance && allRoundPoints.length > 1) {
            fitRoute(mapInstance, allRoundPoints);
        }
    }, [isLineComplete, mapInstance, allRoundPoints]);

    // Leave the current card and let the replay run on to the next one. Host-only:
    // it publishes the release so every other device resumes in the same beat,
    // which is what keeps the between-cards category grid in sync.
    const resumeReplay = useCallback(() => {
        setActiveSubmission(null);
        setIsPaused(false);
        writeCursor(currentRoundIndex, null, false);
    }, [writeCursor, currentRoundIndex]);
    const resumeReplayRef = useRef(resumeReplay);
    useEffect(() => {
        resumeReplayRef.current = resumeReplay;
    });

    // Host-only auto-advance: once everyone present has voted, resume the replay,
    // which surfaces (and publishes) the next card. Non-hosts never advance on
    // their own tally — they follow the published cursor instead.
    useEffect(() => {
        if (!isHost) return;
        let timeoutId: ReturnType<typeof setTimeout>;

        if (votingStats.isComplete && activeSubLatest && isPaused) {
            timeoutId = setTimeout(() => resumeReplayRef.current(), 100);
        }
        return () => clearTimeout(timeoutId);
    }, [isHost, votingStats.isComplete, activeSubLatest, isPaused]);

    // Non-host follow: mirror the host's published state.
    //   • a card id  -> vote on that card (and snap the replay onto it)
    //   • null       -> the host moved on; drop the card so the category grid
    //                   shows here too, and let the local replay carry on
    //   • complete   -> the host finished the round; jump to the finished board
    // Also restores a reloaded non-host onto whatever is current. The host takes
    // its cursor from its own replay, so it skips this entirely.
    //
    // Edge-triggered on the published value, not level-triggered. A null cursor is
    // the host saying "I moved on" once; as a standing state it would also cancel a
    // pause this device entered on its own — its replay reaching the next card a
    // beat before the host published it — and the device would skip cards from
    // there on. The ref is only advanced once the value has actually been acted on,
    // so a cursor naming a submission we haven't received yet is retried.
    useEffect(() => {
        if (isHost || !isDataLoaded) return;
        const prev = lastCursorRef.current;
        if (prev && prev.sub === cursorSubId && prev.complete === cursorLineComplete) return;

        if (cursorSubId && !cursorLineComplete) {
            const sub = submissions.find((s) => s.id === cursorSubId);
            if (!sub) {
                // The host is on a card we never received — a submission INSERT is
                // not replayed on this channel, and a dropped socket loses the rest.
                // Refetch once per unknown id rather than stalling on this card.
                if (missingSubFetchRef.current !== cursorSubId) {
                    missingSubFetchRef.current = cursorSubId;
                    supabase
                        .from('submissions')
                        .select('*')
                        .eq('game_id', gameId)
                        .then(({ data }) => data && setSubmissions(data));
                }
                return;
            }
            if (!roundPlayerIds.has(sub.player_id)) return;
            lastCursorRef.current = { sub: cursorSubId, complete: cursorLineComplete };
            if (activeSubmission?.id !== cursorSubId) snapToSub(sub);
            return;
        }

        lastCursorRef.current = { sub: cursorSubId, complete: cursorLineComplete };
        setActiveSubmission(null);
        setIsPaused(false);
        if (cursorLineComplete) {
            drawAtProgress(1);
            setIsLineComplete(true);
        } else {
            setIsLineComplete(false);
        }
    }, [isHost, isDataLoaded, gameId, cursorSubId, cursorLineComplete, submissions, roundPlayerIds, activeSubmission, snapToSub, drawAtProgress]);

    // Host restore-on-reload (once): if the host reloads mid-voting, jump its
    // replay to the persisted card instead of replaying from the round's start.
    useEffect(() => {
        if (!isHost || hostRestoredRef.current || !isDataLoaded) return;
        hostRestoredRef.current = true;
        if (cursorLineComplete) {
            // The round was already finished — don't replay it (and re-publish
            // every card) just because the host reloaded.
            drawAtProgress(1);
            setIsLineComplete(true);
            return;
        }
        if (!cursorSubId) return;
        const sub = submissions.find((s) => s.id === cursorSubId);
        if (sub && roundPlayerIds.has(sub.player_id)) snapToSub(sub);
    }, [isHost, isDataLoaded, cursorSubId, cursorLineComplete, submissions, roundPlayerIds, snapToSub, drawAtProgress]);

    const handleVote = async (sub: Submission, voteIsYes: boolean) => {
        const newVotes = { ...sub.votes, [playerId]: voteIsYes };
        setSubmissions((prev) => prev.map((s) => (s.id === sub.id ? { ...s, votes: newVotes } : s)));

        const { error } = await supabase.rpc('register_vote', {
            p_submission_id: sub.id,
            p_player_id: playerId,
            p_vote: voteIsYes,
        });

        if (error) {
            console.error(error);
            toast.error(t('voting.errorVote'));
        }
    };

    const handleHype = async (sub: Submission) => {
        const hypeKey = `${HYPE_PREFIX}${playerId}`;
        const nextHype = !(sub.votes?.[hypeKey] === true);
        // Hyping implies a Yes vote — you can't cheer something you're voting down.
        const newVotes = { ...sub.votes, [hypeKey]: nextHype, ...(nextHype ? { [playerId]: true } : {}) };
        setSubmissions((prev) => prev.map((s) => (s.id === sub.id ? { ...s, votes: newVotes } : s)));

        const calls = [supabase.rpc('register_hype', { p_submission_id: sub.id, p_player_id: playerId, p_hype: nextHype })];
        if (nextHype) {
            calls.push(supabase.rpc('register_vote', { p_submission_id: sub.id, p_player_id: playerId, p_vote: true }));
        }
        const results = await Promise.all(calls);
        if (results.some((r) => r.error)) {
            results.forEach((r) => r.error && console.error(r.error));
            toast.error(t('voting.errorVote'));
        }
    };

    const handleScaleVote = async (sub: Submission, value: number) => {
        const clamped = Math.max(0, Math.min(10, Math.round(value)));
        const newVotes = { ...sub.votes, [playerId]: clamped };
        setSubmissions((prev) => prev.map((s) => (s.id === sub.id ? { ...s, votes: newVotes } : s)));

        const { error } = await supabase.rpc('register_scale_vote', {
            p_submission_id: sub.id,
            p_player_id: playerId,
            p_value: clamped,
        });

        if (error) {
            console.error(error);
            toast.error(t('voting.errorVote'));
        }
    };

    const handleNextPlayer = () => {
        if (currentRoundIndex < rounds.length - 1) {
            const nextIndex = currentRoundIndex + 1;
            // Reset + advance locally so the host doesn't wait on the round-trip, then
            // publish so every other device advances via the games subscription.
            applyRoundIndex(nextIndex);
            writeCursor(nextIndex, null, false);
        } else {
            onFinishGame();
        }
    };

    // Host force-advance: accept whatever votes the current card has and move on,
    // without waiting for everyone. Resuming surfaces + publishes the next card,
    // exactly like the auto-advance path.
    const handleAcceptVotes = () => {
        resumeReplay();
    };

    const handleSkipToPodium = () => {
        onFinishGame();
    };

    // while animation
    const activeCategoryMarkers = useMemo(() => {
        if (!displaySub || isLineComplete) return null;

        const activeCat = categoryDetails.find((cat) => cat.categoryName === displaySub.category);
        if (!activeCat) return null;

        return activeCat.matchedPlaces.map((place, pIdx) => {
            const mId = `active-${displaySub.id}-${pIdx}`;
            return (
                <MarkerF
                    key={mId}
                    position={{ lat: place.lat, lng: place.lng }}
                    options={{
                        icon: {
                            path: window.google.maps.SymbolPath.CIRCLE,
                            scale: 8,
                            fillColor: '#1d5fae',
                            fillOpacity: 1,
                            strokeWeight: 1.5,
                            strokeColor: '#154a8a',
                        },
                        label: {
                            text: place.name,
                            className: 'bg-slate-900/90 text-white p-3 rounded-lg border border-sign-white text-[10px] font-bold mt-10 whitespace-nowrap shadow-lg',
                            color: '#f2f1ec',
                        },
                    }}
                    animation={typeof window !== 'undefined' && window.google ? window.google.maps.Animation.DROP : undefined}
                />
            );
        });
    }, [displaySub, isLineComplete, categoryDetails]);

    const categoryScoreMap = useMemo(() => {
        const m = new Map<string, number>();
        categoryDetails.forEach((cat) => {
            if (typeof cat.score === 'number') m.set((cat.categoryName || '').toLowerCase(), cat.score);
        });
        return m;
    }, [categoryDetails]);

    const labelForCategory = (name: string) => {
        // Translate the display label (individual translation) but key the dev
        // score off the canonical name, which is what categoryDetails stores.
        const label = labelByCategory[name] ?? name;
        const score = categoryScoreMap.get((name || '').toLowerCase());
        return isDeveloper && typeof score === 'number' ? `${label} (${score})` : label;
    };

    const groupedFinalPlaces = useMemo(() => {
        if (!categoryDetails) return [];

        const activeNames = new Set(gameCategories.map((c) => (c || '').toLowerCase()));
        const map = new Map<string, { lat: number; lng: number; categoryNames: string[] }>();

        categoryDetails.forEach((cat) => {
            if (!activeNames.has((cat.categoryName || '').toLowerCase())) return;
            cat.matchedPlaces.forEach((place) => {
                const key = `${place.lat.toFixed(6)},${place.lng.toFixed(6)}`;

                if (!map.has(key)) {
                    map.set(key, { lat: place.lat, lng: place.lng, categoryNames: [] });
                }

                const entry = map.get(key)!;
                if (!entry.categoryNames.includes(cat.categoryName)) {
                    entry.categoryNames.push(cat.categoryName);
                }
            });
        });

        return Array.from(map.values());
    }, [categoryDetails, gameCategories]);

    let finalCategoryMarkers = null;
    let finalSubmissionMarkers = null;
    let presetCategoryMarkers = null;

    if (isLineComplete) {
        // Green markers for the preset's target spots (imported games only): hover
        // shows the name + preview, click opens that location in the right Street View.
        if (presetPositions.length > 0) {
            presetCategoryMarkers = presetPositions.map((cat, idx) => {
                const mId = `preset-${idx}`;
                const labelConfig = {
                    text: labelForCategory(cat.categoryName),
                    className: 'bg-slate-900/90 text-white p-3 rounded-lg border border-sign-white text-[10px] font-bold mt-10 whitespace-nowrap shadow-lg',
                    color: '#f2f1ec',
                };
                return (
                    <MarkerF
                        key={mId}
                        position={{ lat: cat.lat, lng: cat.lng }}
                        onLoad={(marker) => markersRef.current.set(mId, marker)}
                        onUnmount={() => markersRef.current.delete(mId)}
                        onMouseOver={() => {
                            const marker = markersRef.current.get(mId);
                            if (marker) {
                                marker.setLabel(labelConfig);
                                marker.setZIndex(100);
                            }
                            setHoveredFinalMarker({ lat: cat.lat, lng: cat.lng, categoryNames: [cat.categoryName] });
                        }}
                        onMouseOut={() => {
                            const marker = markersRef.current.get(mId);
                            if (marker) {
                                marker.setLabel(null);
                                marker.setZIndex(4);
                            }
                            setHoveredFinalMarker(null);
                        }}
                        onClick={() => {
                            setSelectedFinalMarker({ lat: cat.lat, lng: cat.lng, categoryNames: [cat.categoryName] });
                            setSelectedSubmission(null);
                            setIsStreetViewVisible(true);
                        }}
                        options={{
                            icon: {
                                path: window.google.maps.SymbolPath.CIRCLE,
                                scale: 7,
                                fillColor: '#0f5c3a',
                                fillOpacity: 1,
                                strokeWeight: 2,
                                strokeColor: '#154a8a',
                            },
                            zIndex: 4,
                        }}
                    />
                );
            });
        }

        // Add submission markers (yellow) for every teammate in the round
        const currentPlayerSubmissions = submissions.filter((s) => roundPlayerIds.has(s.player_id));
        finalSubmissionMarkers = currentPlayerSubmissions.map((sub) => {
            const mId = `final-sub-${sub.id}`;
            return (
                <MarkerF
                    key={mId}
                    position={{ lat: sub.lat, lng: sub.lng }}
                    onLoad={(marker) => markersRef.current.set(mId, marker)}
                    onUnmount={() => markersRef.current.delete(mId)}
                    onMouseOver={() => {
                        const marker = markersRef.current.get(mId);
                        if (marker) {
                            marker.setZIndex(100);
                        }
                    }}
                    onMouseOut={() => {
                        const marker = markersRef.current.get(mId);
                        if (marker) {
                            marker.setZIndex(6);
                        }
                    }}
                    onClick={() => {
                        setSelectedSubmission(sub);
                        setSelectedFinalMarker(null);
                        setIsStreetViewVisible(true);
                    }}
                    options={{
                        icon: {
                            path: window.google.maps.SymbolPath.CIRCLE,
                            scale: 8,
                            fillColor: '#fac800',
                            fillOpacity: 1,
                            strokeWeight: 2,
                            strokeColor: '#ffffff',
                        },
                        zIndex: 6,
                    }}
                    animation={typeof window !== 'undefined' && window.google ? window.google.maps.Animation.DROP : undefined}
                />
            );
        });

        // Add category markers (existing logic)
        finalCategoryMarkers = groupedFinalPlaces.map((group, idx) => {
            const mId = `final-group-${idx}`;
            const combinedCategories = group.categoryNames.map(labelForCategory).join(' • ');

            const labelConfig = {
                text: combinedCategories,
                className: 'bg-slate-900/90 text-white p-3 rounded-lg border border-sign-white text-[10px] font-bold mt-10 whitespace-nowrap shadow-lg',
                color: '#f2f1ec',
            };

            return (
                <MarkerF
                    key={mId}
                    position={{ lat: group.lat, lng: group.lng }}
                    onLoad={(marker) => markersRef.current.set(mId, marker)}
                    onUnmount={() => markersRef.current.delete(mId)}
                    onMouseOver={() => {
                        const marker = markersRef.current.get(mId);
                        if (marker) {
                            if (categorySource !== 'nearbyStreetView') {
                                marker.setLabel(labelConfig);
                            }
                            marker.setZIndex(100);
                            setHoveredFinalMarker({
                                lat: group.lat,
                                lng: group.lng,
                                categoryNames: group.categoryNames,
                            });
                        }
                    }}
                    onMouseOut={() => {
                        const marker = markersRef.current.get(mId);
                        if (marker) {
                            marker.setLabel(null);
                            marker.setZIndex(5);
                        }
                        setHoveredFinalMarker(null);
                    }}
                    onClick={() => {
                        setSelectedFinalMarker({
                            lat: group.lat,
                            lng: group.lng,
                            categoryNames: group.categoryNames,
                        });
                        setSelectedSubmission(null);
                        setIsStreetViewVisible(true);
                    }}
                    options={{
                        icon: {
                            path: window.google.maps.SymbolPath.CIRCLE,
                            scale: group.categoryNames.length > 1 ? 10 : 8,
                            fillColor: '#1d5fae',
                            fillOpacity: 1,
                            strokeWeight: group.categoryNames.length > 1 ? 2 : 1.5,
                            strokeColor: '#154a8a',
                        },
                        zIndex: 5,
                    }}
                    animation={typeof window !== 'undefined' && window.google ? window.google.maps.Animation.DROP : undefined}
                />
            );
        });
    }

    const currentMapOptions = useMemo(() => {
        const interactive = isLineComplete || (isPaused && !isLineComplete);
        return mapOptions({
            streetViewControl: false,
            disableDefaultUI: true,
            clickableIcons: false,
            gestureHandling: interactive ? 'greedy' : 'none',
            scrollwheel: interactive,
            disableDoubleClickZoom: !interactive,
            draggable: interactive,
            keyboardShortcuts: interactive,
            zoomControl: interactive,
            styles: [],
        });
    }, [isLineComplete, isPaused]);

    useEffect(() => {
        if (!mapInstance) return;
        if (isPaused && !isLineComplete) {
            const zoom = mapInstance.getZoom();
            const center = mapInstance.getCenter();
            if (typeof zoom === 'number' && center) {
                prePauseViewRef.current = { zoom, center: { lat: center.lat(), lng: center.lng() } };
            }
        } else if (isLineComplete) {
            // The round is over and gets re-framed as a whole. A non-host gets
            // "unpaused" and "complete" in one update, so the view saved at its last
            // card was never restored; keeping it would leak into the next round.
            prePauseViewRef.current = null;
        } else if (prePauseViewRef.current) {
            mapInstance.setZoom(prePauseViewRef.current.zoom);
            mapInstance.setCenter(prePauseViewRef.current.center);
            prePauseViewRef.current = null;
        }
    }, [isPaused, isLineComplete, mapInstance]);

    const panoramaOptions = useMemo(() => {
        if (selectedSubmission) {
            return {
                ...panoTarget(selectedSubmission),
                pov: {
                    heading: finiteOr(selectedSubmission.heading, 0),
                    pitch: finiteOr(selectedSubmission.pitch, 0),
                },
                zoom: finiteOr(selectedSubmission.zoom, 3),
                visible: true,
                addressControl: false,
                showRoadLabels: false,
                enableCloseButton: false,
                linksControl: false,
                panControl: false,
                fullscreenControl: false,
                motionTracking: false,
                zoomControl: false,
            };
        }
        if (selectedFinalMarker) {
            const options: google.maps.StreetViewPanoramaOptions = {
                position: {
                    lat: selectedFinalMarker.lat,
                    lng: selectedFinalMarker.lng,
                },
                zoom: 3,
                visible: true,
                addressControl: false,
                showRoadLabels: false,
                enableCloseButton: false,
                linksControl: false,
                panControl: false,
                fullscreenControl: false,
                motionTracking: false,
                zoomControl: false,
            };
            // Use fetched optimal heading if available
            if (optimalHeading !== null) {
                options.pov = { heading: optimalHeading, pitch: 0 };
            }
            return options;
        }
        if (displaySub) {
            return {
                ...panoTarget(displaySub),
                pov: { heading: finiteOr(displaySub.heading, 0), pitch: finiteOr(displaySub.pitch, 0) },
                zoom: finiteOr(displaySub.zoom, 3),
                visible: true,
                addressControl: false,
                showRoadLabels: false,
                enableCloseButton: false,
                linksControl: false,
                panControl: false,
                fullscreenControl: false,
                motionTracking: false,
                zoomControl: false,
            };
        }
        return undefined;
        // Keyed on the displayed submission's IDENTITY (its location/POV are fixed
        // per id), not the object reference — otherwise an incoming vote rebuilds
        // this options object and @react-google-maps re-applies it, resetting the
        // local user's camera. See the reset effect above.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [displaySub?.id, optimalHeading, selectedFinalMarker, selectedSubmission]);

    const panoramaKey = selectedSubmission?.id ? `submission-${selectedSubmission.id}` : selectedFinalMarker ? `final-${selectedFinalMarker.lat}-${selectedFinalMarker.lng}-${selectedFinalMarker.categoryNames.join('|')}` : displaySub?.id ? `display-${displaySub.id}` : 'default';

    if (!isLoaded || !isDataLoaded) {
        return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-sign-white font-black text-2xl tracking-[-0.02em]">{t('common.loading')}</div>;
    }

    if (isDataLoaded && playersWithPaths.length === 0) {
        return (
            <div className="relative min-h-screen overflow-hidden bg-slate-950 flex flex-col items-center justify-center text-white">
                <h2 className="relative text-2xl font-black mb-4 text-sign-white tracking-[-0.02em]">{t('voting.noPathsFound')}</h2>
                <p className="relative text-slate-300 mb-8">{t('voting.noPathsDesc')}</p>
                {isHost && (
                    <button type="button" onClick={onFinishGame} className="press relative px-6 py-3 bg-accent text-accent-ink hover:brightness-110 rounded-lg font-black">
                        {t('voting.endGame')}
                    </button>
                )}
            </div>
        );
    }

    const activeTally = tallyVotes(activeSubLatest?.votes);
    const yesVotes = activeSubLatest ? activeTally.yes : 0;
    const noVotes = activeSubLatest ? activeTally.no : 0;
    const hypeVotes = activeSubLatest ? activeTally.hype : 0;
    const hasHypedActive = activeSubLatest ? hasHyped(activeSubLatest.votes, playerId) : false;

    // Subtle voting-progress counter: how many submissions across the WHOLE game
    // have surfaced for voting so far vs. the total that will. Only submissions
    // belonging to players with a recorded path ever get a card (see roundData),
    // so total excludes any that couldn't be replayed. `allShownSubIds` is kept
    // in sync on every device (host replay + non-host cursor follow) and, unlike
    // `shownSubIds`, is never reset between rounds — so it works for spectators
    // too and tracks progress across every player, not just the current one.
    const gameSubTotal = submissions.reduce((n, s) => n + (playersWithPaths.some((p) => p.id === s.player_id) ? 1 : 0), 0);
    const gameSubDone = allShownSubIds.size;

    const totalCategories = currentBoard?.length || 0;
    let columns = 1;
    let rows = 1;

    if (gameMode === 'bingo') {
        columns = gridSize;
        rows = gridSize;
    } else {
        columns = Math.ceil(totalCategories / maxItemsPerColumn) || 1;
        rows = Math.ceil(totalCategories / columns) || 1;
    }

    return (
        <div className={`flex ${isNarrow ? 'flex-col' : 'flex-row'} h-[100dvh] w-screen overflow-hidden bg-slate-950`}>
            <PlayerManagementPanel open={showPlayers} onClose={() => setShowPlayers(false)} players={players} onlinePlayers={onlinePlayers} playerId={playerId} gameHostId={gameHostId} kickPlayer={kickPlayer} banPlayer={banPlayer} makeHost={makeHost} />

            {/* Skip-to-podium confirmation: ending voting early is destructive, so
                warn before jumping to the results. */}
            {showSkipConfirm && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-6 animate-in fade-in duration-200" role="dialog" aria-modal="true" onClick={() => setShowSkipConfirm(false)}>
                    <div className="glass-dark w-full max-w-md rounded-xl p-8 animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-2xl font-black text-sign-white mb-3 text-center tracking-[-0.02em]">{t('voting.skipConfirmTitle')}</h2>
                        <p className="text-slate-300 text-center mb-8 leading-relaxed">{t('voting.skipConfirmBody')}</p>
                        <div className="flex gap-3">
                            <button type="button" onClick={() => setShowSkipConfirm(false)} className="press flex-1 py-3 rounded-lg font-bold uppercase text-sm border-2 border-sign-white text-sign-white hover:bg-sign-white hover:text-plate transition-colors">
                                {t('common.cancel')}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowSkipConfirm(false);
                                    handleSkipToPodium();
                                }}
                                className="press flex-1 py-3 rounded-lg font-black uppercase text-sm bg-red-600 text-white hover:bg-red-500 transition-colors"
                            >
                                {t('voting.skipConfirmButton')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Left Panel (Map) */}
            <div className={`relative ${isNarrow ? 'w-full h-1/2' : 'w-1/2 h-full'} z-10 flex-shrink-0`}>
                <GoogleMap onLoad={(map) => setMapInstance(map)} mapContainerClassName="w-full h-full" options={currentMapOptions}>
                    {roundData.map((pd) => (
                        <Polyline
                            key={`pl-${pd.player.id}`}
                            path={isLineComplete ? pd.rawPath : dummyPath}
                            onLoad={(p) => polylineRefs.current.set(pd.player.id, p)}
                            onUnmount={() => polylineRefs.current.delete(pd.player.id)}
                            options={{
                                strokeColor: pd.color,
                                strokeOpacity: 0.8,
                                strokeWeight: 6,
                                zIndex: 10000,
                            }}
                        />
                    ))}

                    {!isLineComplete &&
                        roundData.map((pd) => (
                            <MarkerF
                                key={`mk-${pd.player.id}`}
                                position={pd.rawPath[0] || dummyPos}
                                onLoad={(m) => movingMarkerRefs.current.set(pd.player.id, m)}
                                onUnmount={() => movingMarkerRefs.current.delete(pd.player.id)}
                                icon={{
                                    path: window.google.maps.SymbolPath.CIRCLE,
                                    scale: 8,
                                    fillColor: '#ffffff',
                                    fillOpacity: 1,
                                    strokeColor: pd.color,
                                    strokeWeight: 4,
                                }}
                            />
                        ))}

                    {/* Category Markers */}
                    {activeCategoryMarkers}

                    {/* Final Category Markers */}
                    {finalCategoryMarkers}

                    {/* Final Submission Markers */}
                    {finalSubmissionMarkers}

                    {/* Preset Category Position Markers */}
                    {presetCategoryMarkers}

                    {hoveredFinalMarker && (categorySource === 'nearbyStreetView' || presetPositions.length > 0) && (
                        <OverlayViewF
                            position={{
                                lat: hoveredFinalMarker.lat,
                                lng: hoveredFinalMarker.lng,
                            }}
                            mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
                            getPixelPositionOffset={(width, height) => ({
                                x: -(width / 2),
                                y: -(height + 15),
                            })}
                        >
                            <div className="glass-dark flex flex-col rounded-lg overflow-hidden pointer-events-none w-[240px] animate-in fade-in slide-in-from-bottom-2 duration-200">
                                <div className="bg-sign-white text-plate px-3 py-2 text-center font-black text-[11px] uppercase flex flex-col gap-0.5">
                                    {hoveredFinalMarker.categoryNames.map((name, i) => (
                                        <span key={i}>{labelForCategory(name)}</span>
                                    ))}
                                </div>
                                <img src={`https://maps.googleapis.com/maps/api/streetview?size=640x640&location=${hoveredFinalMarker.lat},${hoveredFinalMarker.lng}&fov=120&source=outdoor&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`} alt={hoveredFinalMarker.categoryNames[0]} className="w-full h-[240px] object-cover block" />
                            </div>
                        </OverlayViewF>
                    )}

                    {/* Radius Circle */}
                    {isLineComplete && (
                        <Circle
                            center={startingPoint || { lat: 20, lng: 0 }}
                            radius={generationRadius * 100}
                            options={{
                                fillOpacity: 0,
                                strokeColor: '#f5b800',
                                strokeOpacity: 0.8,
                                strokeWeight: 3,
                                clickable: false,
                            }}
                        />
                    )}
                </GoogleMap>

                <div className="absolute top-6 left-6 right-6 z-10 flex justify-between items-start pointer-events-none">
                    <div className="flex items-center gap-4">
                        {/* One deep plate carries title and players, so neither has to fight the
                            map labels underneath. */}
                        <div className="glass-dark rounded-xl px-5 py-3">
                            <h1 className="text-2xl font-black tracking-[-0.02em] text-sign-white">{t('voting.journeyReplay')}</h1>
                            <p className="font-bold mt-0.5 text-sm">
                                {/* color player name with their path color */}
                                <span className="text-slate-300">
                                    <span className="text-slate-300 font-bold">{t('voting.following')} </span>
                                    {roundData.map((pd, index) => (
                                        <Fragment key={pd.player.id}>
                                            {/* Player name in their specific color */}
                                            <span style={{ color: pd.color }}>{playerLabel(pd.player.name)}</span>

                                            {/* Separators in the default text color */}
                                            {index < roundData.length - 2 ? ', ' : index === roundData.length - 2 ? ` ${t('sv.and')} ` : ''}
                                        </Fragment>
                                    ))}
                                </span>
                            </p>
                        </div>
                    </div>

                    {isHost && (
                        // Same deep plate as the title, so the controls never sit loose on map labels.
                        <div className="glass-dark flex items-start gap-2 rounded-xl p-2">
                            {(activeSubLatest || currentRoundIndex < rounds.length - 1) && (
                                <div className="flex flex-col gap-2">
                                    {activeSubLatest && (
                                        <button type="button" onClick={handleAcceptVotes} className="press pointer-events-auto font-bold px-6 py-3 rounded-lg bg-sign-white text-plate hover:brightness-95">
                                            {t('voting.acceptVotes')}
                                        </button>
                                    )}
                                    {currentRoundIndex < rounds.length - 1 && (
                                        <button type="button" onClick={() => setShowSkipConfirm(true)} title={t('voting.skipTitle')} className="press pointer-events-auto font-bold px-6 py-3 rounded-lg bg-red-600 text-white hover:bg-red-500">
                                            {t('voting.skipTitle')}
                                        </button>
                                    )}
                                </div>
                            )}
                            <button type="button" onClick={() => setShowPlayers((v) => !v)} title={t('players.panelTitle')} className={`glass-dark press pointer-events-auto flex h-12 w-12 items-center justify-center rounded-md ${showPlayers ? 'bg-sign-white !text-plate' : 'text-white'}`}>
                                <FaUsers size={18} />
                            </button>
                        </div>
                    )}
                </div>

                {/* Subtle submission-progress counter: X of Y submissions across the
                    whole game surfaced for voting so far. */}
                {gameSubTotal > 0 && (
                    <div className="glass-dark absolute bottom-6 left-6 z-10 flex items-center gap-3 rounded-lg px-4 py-2.5 pointer-events-none animate-in fade-in duration-300">
                        <div className="h-1 w-20 overflow-hidden rounded-full bg-white/15">
                            <div className="h-full rounded-full bg-sign-white transition-[width] duration-500 ease-out" style={{ width: `${(gameSubDone / gameSubTotal) * 100}%` }} />
                        </div>
                        <span className="text-xs font-bold tabular-nums text-slate-300">
                            {gameSubDone}/{gameSubTotal}
                        </span>
                    </div>
                )}

                {isLineComplete && !activeSubLatest && (
                    <div className="glass-dark absolute bottom-6 left-1/2 -translate-x-1/2 z-40 p-6 rounded-xl w-[350px] text-center animate-in zoom-in-90 duration-300">
                        <h2 className="text-2xl font-black tracking-[-0.02em] text-sign-white mb-2">{t('voting.journeyOf', { player: roundLabel })}</h2>
                        <p className="text-slate-300 font-medium mb-6">{t('voting.complete')}</p>

                        {isHost ? (
                            <button type="button" onClick={handleNextPlayer} className="press w-full py-3 rounded-lg font-black uppercase text-sm bg-accent text-accent-ink hover:brightness-110">
                                {currentRoundIndex < rounds.length - 1 ? t('voting.nextPlayer') : t('voting.showPodium')}
                            </button>
                        ) : (
                            <p className="text-sm text-slate-300 font-bold">{t('common.waitingForHost')}</p>
                        )}
                    </div>
                )}
            </div>

            {/* Right Panel */}
            <div className={`relative ${isNarrow ? 'w-full h-1/2' : 'w-1/2 h-full'} bg-slate-950 z-20 overflow-hidden`}>
                {/* Progress Bar */}
                {isNarrow ? (
                    <div className="absolute left-0 top-0 right-0 h-1.5 z-40 bg-slate-950/60 border-b border-sign-white/30">
                        <div
                            ref={progressBarRef}
                            className={`absolute top-0 left-0 w-full h-full bg-accent origin-left`}
                            style={{
                                transform: 'scaleX(0)',
                                transition: 'transform 0.1s linear',
                            }}
                        ></div>
                    </div>
                ) : (
                    <div className="absolute left-0 top-0 bottom-0 w-1.5 z-40 bg-slate-950/60 border-r border-sign-white/30">
                        <div
                            ref={progressBarRef}
                            className={`absolute top-0 left-0 w-full h-full bg-accent origin-top`}
                            style={{
                                transform: 'scaleY(0)',
                                transition: 'transform 0.1s linear',
                            }}
                        ></div>
                    </div>
                )}

                {/* STREETVIEW CONTAINER */}
                <div className={`absolute inset-0 ${isNarrow ? 'pt-1.5' : 'pl-1.5'} flex flex-col z-30 bg-slate-950 transition-all duration-500 ease-in-out ${isStreetViewVisible ? 'opacity-100 translate-x-0 pointer-events-auto' : 'opacity-0 translate-x-12 pointer-events-none'}`}>
                    <div className="flex-grow relative w-full">
                        <GoogleMap
                            mapContainerClassName="w-full h-full"
                            center={
                                selectedSubmission
                                    ? { lat: selectedSubmission.lat, lng: selectedSubmission.lng }
                                    : selectedFinalMarker
                                        ? {
                                            lat: selectedFinalMarker.lat,
                                            lng: selectedFinalMarker.lng,
                                        }
                                        : displaySub
                                            ? { lat: displaySub.lat, lng: displaySub.lng }
                                            : dummyPos
                            }
                            options={{ disableDefaultUI: true, gestureHandling: 'greedy' }}
                        >
                            {(displaySub || selectedSubmission || selectedFinalMarker) && (
                                <StreetViewPanorama
                                    key={panoramaKey}
                                    options={panoramaOptions}
                                    onLoad={(panorama) => {
                                        streetViewPanoramaRef.current = panorama;
                                        // Set POV immediately if we have optimal heading for category markers
                                        if (selectedFinalMarker && optimalHeading !== null) {
                                            setTimeout(() => {
                                                panorama.setPov({
                                                    heading: optimalHeading,
                                                    pitch: 0,
                                                });
                                            }, 100);
                                        }
                                    }}
                                />
                            )}
                        </GoogleMap>

                        {/* Recentre on the submitted viewpoint. Panning and zooming
                            around a card is encouraged — you often have to look
                            behind a pole to judge it — but there was no way back to
                            what the player actually claimed. */}
                        {(viewedSub || selectedFinalMarker) && (
                            <button type="button" onClick={handleResetView} title={t('voting.resetView')} aria-label={t('voting.resetView')} className="glass-dark press absolute right-4 top-4 z-10 flex h-11 items-center gap-2 rounded-lg px-4 text-sm font-bold text-white hover:brightness-125">
                                <FaUndoAlt size={13} />
                                <span className="hidden sm:inline">{t('voting.resetView')}</span>
                            </button>
                        )}
                    </div>

                    <div className="glass-dark w-full !border-x-0 !border-b-0 border-t-2 !border-t-sign-white rounded-none p-6 z-20">
                        {displaySub && !selectedSubmission && !selectedFinalMarker ? (
                            <>
                                <VotingPanel displaySub={displaySub} activeSubLatest={activeSubLatest} votingStats={votingStats} yesVotes={yesVotes} noVotes={noVotes} hypeVotes={hypeVotes} hasHyped={hasHypedActive} players={players} playerId={playerId} teamMode={teamMode} scaleVoting={isScaleCategory(votingMode, categoryVoteModes, displaySub.category)} onVote={handleVote} onHype={handleHype} onScaleVote={handleScaleVote} />
                                {offlineBlockers.length > 0 && <p className="mt-3 text-center text-xs font-semibold text-red-400">{t('voting.playerOffline', { player: offlineBlockers.map((p) => p.name).join(', ') })}</p>}
                            </>
                        ) : selectedSubmission ? (
                            <div className="max-w-xl mx-auto">
                                <h3 className="text-xl sm:text-2xl font-black tracking-[-0.02em] text-sign-white mb-1 text-center truncate">{labelForCategory(selectedSubmission.category)}</h3>
                                <p className="text-sm text-slate-300 mb-4 text-center font-semibold">{t('voting.submissionBy', { player: playerLabel(players.find((p) => p.id === selectedSubmission.player_id)?.name ?? '') })}</p>
                                <div className="mb-4 text-center">
                                    <div className="text-sm text-slate-300 mb-2">{t('voting.votingResults')}</div>
                                    <div className="flex gap-4 justify-center">
                                        {isScaleCategory(votingMode, categoryVoteModes, selectedSubmission.category) ? (
                                            <>
                                                <div className="text-sign-white font-bold">{t('voting.avgLabel', { value: tallyScale(selectedSubmission.votes).avg.toFixed(1) })}</div>
                                                <div className="text-sign-white font-bold">{t('voting.scaleSumLabel', { sum: tallyScale(selectedSubmission.votes).sum })}</div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="text-green-400 font-bold">{t('voting.yesLabel', { count: tallyVotes(selectedSubmission.votes).yes })}</div>
                                                <div className="text-red-400 font-bold">{t('voting.noLabel', { count: tallyVotes(selectedSubmission.votes).no })}</div>
                                                {tallyVotes(selectedSubmission.votes).hype > 0 && <div className="text-sign-white font-bold">{t('voting.bonusLabel', { count: tallyVotes(selectedSubmission.votes).hype })}</div>}
                                            </>
                                        )}
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        setSelectedSubmission(null);
                                        setIsStreetViewVisible(false);
                                    }}
                                    className="press w-full py-4 rounded-lg font-black uppercase text-lg border-2 border-sign-white text-sign-white hover:bg-sign-white hover:text-plate transition-colors"
                                >
                                    {t('voting.backToBoard')}
                                </button>
                            </div>
                        ) : selectedFinalMarker ? (
                            <div className="max-w-xl mx-auto">
                                <h3 className="text-xl sm:text-2xl font-black tracking-[-0.02em] text-sign-white mb-1 text-center truncate">{selectedFinalMarker.categoryNames.map(labelForCategory).join(' • ')}</h3>
                                <p className="text-sm text-slate-300 mb-4 text-center font-semibold">{t('voting.targetLocation')}</p>
                                <button
                                    onClick={() => {
                                        setSelectedFinalMarker(null);
                                        setIsStreetViewVisible(false);
                                    }}
                                    className="press w-full py-4 rounded-lg font-black uppercase text-lg border-2 border-sign-white text-sign-white hover:bg-sign-white hover:text-plate transition-colors"
                                >
                                    {t('voting.backToBoard')}
                                </button>
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* BINGO BOARD CONTAINER */}
                <div className={`absolute inset-0 flex flex-col items-center justify-center p-8 z-20 transition-all duration-500 ease-in-out ${isStreetViewVisible ? 'opacity-0 -translate-x-12 pointer-events-none' : 'opacity-100 translate-x-0 pointer-events-auto'}`}>
                    <div className="text-center mb-8">
                        <h2 className="text-3xl font-black tracking-[-0.02em] text-sign-white">{t('voting.boardOf', { player: roundLabel })}</h2>
                    </div>

                    {submissions.filter((s) => roundPlayerIds.has(s.player_id)).length === 0 && <div className="glass-dark absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 p-6 rounded-xl text-red-400 font-bold !border-red-500/50 text-center">{t('voting.noSubmissionsForPlayer')}</div>}

                    <div
                        ref={categoryRef}
                        className="grid gap-3 flex-1 w-full"
                        style={{
                            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                            gridAutoFlow: gameMode === 'bingo' ? 'row' : 'column',
                        }}
                    >
                        {currentBoard?.map((category: string, idx: number) => {
                            const sub = submissions.find((s) => roundPlayerIds.has(s.player_id) && s.category === category);
                            const isReached = sub && shownSubIds.has(sub.id);
                            const hint = resolveHint(category, hintByCategory);

                            let yesPercent = 0;
                            let noPercent = 0;
                            let scalePercent = 0;
                            let scaleLabel: string | null = null;
                            let tileClass = 'bg-slate-900 border-dashed border-sign-white/30 text-slate-300 opacity-70 [hyphens:auto] break-all';

                            if (sub) {
                                if (isReached) {
                                    if (isScaleCategory(votingMode, categoryVoteModes, category)) {
                                        const { avg, count } = tallyScale(sub.votes);
                                        if (count > 0) {
                                            scalePercent = (avg / 10) * 100;
                                            scaleLabel = avg.toFixed(1);
                                        }
                                    } else {
                                        const { yes, no } = tallyVotes(sub.votes);
                                        const total = yes + no;

                                        if (total > 0) {
                                            yesPercent = (yes / total) * 100;
                                            noPercent = (no / total) * 100;
                                        }
                                    }
                                    tileClass = 'bg-slate-900 border-sign-white text-sign-white';
                                } else {
                                    tileClass = 'bg-slate-800 border-dashed border-sign-white text-sign-white';
                                }
                            }

                            return (
                                <div key={`${currentRoundIndex}-${idx}`} className={`relative rounded-lg overflow-hidden flex items-center justify-center border-2 transition-colors duration-500 ${tileClass}`}>
                                    {isScaleCategory(votingMode, categoryVoteModes, category) ? (
                                        <div className="absolute left-0 top-0 bottom-0 bg-sign-white/25 transition-all duration-700 ease-out" style={{ width: `${scalePercent}%` }}></div>
                                    ) : (
                                        <>
                                            <div className="absolute left-0 top-0 bottom-0 bg-sign-green transition-all duration-700 ease-out" style={{ width: `${yesPercent}%` }}></div>
                                            <div className="absolute right-0 top-0 bottom-0 bg-red-600/60 transition-all duration-700 ease-out" style={{ width: `${noPercent}%` }}></div>
                                        </>
                                    )}

                                    <span className="relative z-10 text-center font-bold text-sm sm:text-base px-2 drop-shadow-md">
                                        {category}
                                        {scaleLabel && <span className="ml-1.5 text-sign-white font-black">{scaleLabel}</span>}
                                    </span>
                                    {hint && (
                                        <div className="absolute top-1 right-1 z-20 group cursor-help">
                                            <FaInfoCircle className="text-white/60 hover:text-white text-[10px]" />
                                            <div className="glass-dark absolute bottom-full right-0 mb-2 hidden group-hover:block w-max max-w-[200px] text-white text-[10px] p-2 rounded-lg z-[100] whitespace-normal text-center cursor-default">
                                                <span className="font-bold text-sign-white underline">{t('sv.tip')}</span> {hint}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
