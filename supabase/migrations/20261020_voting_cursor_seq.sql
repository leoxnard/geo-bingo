-- =============================================================================
-- VOTING CURSOR: ORDER THE HOST'S WRITES WITH A SEQUENCE NUMBER
-- =============================================================================
-- The host publishes the cursor with separate RPC calls, and these can overtake
-- each other on the way to the database. The common case is a release (null)
-- followed ~16 ms later by the next card, because several submissions often sit
-- at the same spot on the path. When the null landed last, the database said
-- "no card" while the host was waiting for votes on the next one, and every
-- other device ran its replay on to a card the host never showed. A reload did
-- not help, because the stored cursor itself was stale. The one-second retry
-- had the same effect: it could overwrite a newer cursor with an old one.
--
-- voting_cursor_seq is a counter that only goes up. The host sends seq + 1 with
-- every write, and set_voting_cursor drops any write that is not newer than the
-- stored one. Clients also use it to ignore stale realtime echoes and refetches.
--
-- p_seq is optional so a client that still runs the old code keeps working: a
-- write without it is applied as before and just bumps the counter.
-- =============================================================================

ALTER TABLE public.games ADD COLUMN IF NOT EXISTS voting_cursor_seq bigint DEFAULT 0 NOT NULL;

DROP FUNCTION IF EXISTS public.set_voting_cursor(text, text, integer, uuid, boolean);

CREATE OR REPLACE FUNCTION public.set_voting_cursor(
    p_game_id text,
    p_host_id text,
    p_round_index integer,
    p_active_sub_id uuid,
    p_line_complete boolean DEFAULT false,
    p_seq bigint DEFAULT NULL
) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
    IF NOT public.is_valid_host(p_game_id, p_host_id) THEN
        RETURN jsonb_build_object('success', false, 'error', 'NOT_HOST');
    END IF;
    UPDATE games
    SET voting_round_index = p_round_index,
        voting_active_sub_id = p_active_sub_id,
        voting_line_complete = COALESCE(p_line_complete, false),
        voting_cursor_seq = COALESCE(p_seq, voting_cursor_seq + 1)
    WHERE id = p_game_id
      AND (p_seq IS NULL OR voting_cursor_seq < p_seq);
    -- A stale write is not an error: a newer cursor is already stored.
    RETURN jsonb_build_object('success', true, 'applied', FOUND);
END;
$$;

ALTER FUNCTION public.set_voting_cursor(text, text, integer, uuid, boolean, bigint) OWNER TO postgres;
GRANT ALL ON FUNCTION public.set_voting_cursor(text, text, integer, uuid, boolean, bigint) TO anon;
GRANT ALL ON FUNCTION public.set_voting_cursor(text, text, integer, uuid, boolean, bigint) TO authenticated;
GRANT ALL ON FUNCTION public.set_voting_cursor(text, text, integer, uuid, boolean, bigint) TO service_role;
