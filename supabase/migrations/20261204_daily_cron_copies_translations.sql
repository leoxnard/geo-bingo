-- The pg_cron scheduler (ensure_daily_challenge) inserted today's challenge
-- without the candidate's category_translations, so every auto-scheduled daily
-- showed its canonical (usually English) text in all locales. The admin
-- "schedule for date" path already copied them; this aligns the cron path and
-- backfills challenges created before the fix.

CREATE OR REPLACE FUNCTION "public"."ensure_daily_challenge"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
    today date := (now() AT TIME ZONE 'utc')::date;
    cand  daily_challenge_candidates%ROWTYPE;
BEGIN
    IF EXISTS (SELECT 1 FROM daily_challenges WHERE challenge_date = today) THEN
        RETURN jsonb_build_object('success', true, 'created', false);
    END IF;

    SELECT * INTO cand FROM daily_challenge_candidates
    WHERE status = 'approved' AND is_fallback = false
      AND category_norm NOT IN (SELECT lower(trim(category)) FROM daily_challenges)
    ORDER BY reviewed_at NULLS LAST, created_at
    LIMIT 1;

    IF cand.id IS NULL THEN
        SELECT * INTO cand FROM daily_challenge_candidates
        WHERE status = 'approved' AND is_fallback = true
          AND category_norm NOT IN (SELECT lower(trim(category)) FROM daily_challenges)
        ORDER BY created_at
        LIMIT 1;
    END IF;

    IF cand.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'NO_CANDIDATE');
    END IF;

    -- The start point is ONLY ever the admin-validated one on the candidate. When
    -- the admin didn't set one (start_lat/lng NULL), the challenge is true
    -- open-world: the play view drops the player on a world map to navigate freely
    -- (no forced spawn that could trap them indoors).
    INSERT INTO daily_challenges
        (challenge_date, candidate_id, category, category_translations, source, lat, lng, heading, pitch, zoom, boundary, start_lat, start_lng)
    VALUES
        (today, cand.id, cand.category, cand.category_translations, cand.source, cand.lat, cand.lng, cand.heading, cand.pitch, cand.zoom,
         cand.boundary, cand.start_lat, cand.start_lng);

    UPDATE daily_challenge_candidates SET status = 'used' WHERE id = cand.id;

    RETURN jsonb_build_object('success', true, 'created', true, 'category', cand.category);
END;
$$;

-- Backfill: challenges the cron created before this fix.
UPDATE daily_challenges dc
SET category_translations = c.category_translations
FROM daily_challenge_candidates c
WHERE dc.candidate_id = c.id
  AND (dc.category_translations IS NULL OR dc.category_translations = '{}'::jsonb)
  AND c.category_translations IS NOT NULL
  AND c.category_translations <> '{}'::jsonb;
